/* ========================================
   EL SELLO DE PTAHHOTEP
   MOTOR DEL EXAMEN
======================================== */

const CLAVE_EXAMEN = "eg_examen_v1";


/* ========================================
   CREACIÓN DE ELEMENTOS
======================================== */

function crear(tag, clase, texto) {

    const elemento = document.createElement(tag);

    if (clase) elemento.className = clase;

    if (texto != null) elemento.textContent = texto;

    return elemento;

}


/* ========================================
   ALMACENAMIENTO LOCAL
======================================== */

function cargarExamenes() {

    try {

        return JSON.parse(
            localStorage.getItem(CLAVE_EXAMEN)
        ) || {};

    } catch (error) {

        console.error(
            "Error al recuperar los exámenes:",
            error
        );

        return {};

    }

}


function guardarExamenes(examenes) {

    try {

        localStorage.setItem(
            CLAVE_EXAMEN,
            JSON.stringify(examenes)
        );

        return true;

    } catch (error) {

        console.error(
            "Error al guardar el examen:",
            error
        );

        return false;

    }

}


function obtenerHistorial(territorio) {

    const examenes = cargarExamenes();

    return examenes[territorio] || {
        intentos: [],
        mejorResultado: null
    };

}


/* ========================================
   CONTROL DE INTENTOS
======================================== */

function obtenerIntentosVigentes(
    territorio,
    configuracion
) {

    const historial = obtenerHistorial(territorio);

    const periodo =
        configuracion.periodoIntentosHoras *
        60 * 60 * 1000;

    const ahora = Date.now();

    return historial.intentos.filter(
        intento => ahora - intento.fecha < periodo
    );

}


function obtenerIntentosDisponibles(
    territorio,
    configuracion
) {

    const utilizados = obtenerIntentosVigentes(
        territorio,
        configuracion
    ).length;

    return Math.max(
        0,
        configuracion.maximoIntentos - utilizados
    );

}


function obtenerProximoIntento(
    territorio,
    configuracion
) {

    const intentos = obtenerIntentosVigentes(
        territorio,
        configuracion
    );

    if (!intentos.length) return 0;

    const periodo =
        configuracion.periodoIntentosHoras *
        60 * 60 * 1000;

    const primero = Math.min(
        ...intentos.map(intento => intento.fecha)
    );

    return Math.max(
        0,
        primero + periodo - Date.now()
    );

}


function formatearTiempo(milisegundos) {

    const minutosTotales = Math.ceil(
        milisegundos / 60000
    );

    const horas = Math.floor(
        minutosTotales / 60
    );

    const minutos = minutosTotales % 60;

    return `${horas} h ${minutos} min`;

}


/* ========================================
   REGISTRAR UN NUEVO INTENTO
======================================== */

function registrarIntento(
    territorio,
    configuracion
) {

    if (
        obtenerIntentosDisponibles(
            territorio,
            configuracion
        ) <= 0
    ) {

        return null;

    }

    const examenes = cargarExamenes();

    if (!examenes[territorio]) {

        examenes[territorio] = {
            intentos: [],
            mejorResultado: null
        };

    }

    const intento = {

        id: globalThis.crypto?.randomUUID?.() ||
            `${Date.now()}-${Math.random()}`,

        fecha: Date.now(),

        estado: "iniciado",

        resultado: null

    };

    examenes[territorio].intentos.push(intento);

    if (!guardarExamenes(examenes)) {

        return null;

    }

    return intento.id;

}


/* ========================================
   GUARDAR RESULTADO
======================================== */

function guardarResultado(
    territorio,
    intentoId,
    resultado
) {

    const examenes = cargarExamenes();

    const historial = examenes[territorio];

    if (!historial) return false;

    const intento = historial.intentos.find(
        elemento => elemento.id === intentoId
    );

    if (!intento) return false;

    intento.estado = "finalizado";

    intento.resultado = resultado;

    intento.fechaFinalizacion = Date.now();

    if (
        !historial.mejorResultado ||
        resultado.aciertos >
        historial.mejorResultado.aciertos
    ) {

        historial.mejorResultado = resultado;

    }

    return guardarExamenes(examenes);

}


/* ========================================
   REGISTRAR ABANDONO
======================================== */

function registrarAbandono(
    territorio,
    intentoId
) {

    const examenes = cargarExamenes();

    const historial = examenes[territorio];

    if (!historial) return;

    const intento = historial.intentos.find(
        elemento => elemento.id === intentoId
    );

    if (
        intento &&
        intento.estado === "iniciado"
    ) {

        intento.estado = "abandonado";

        intento.fechaFinalizacion = Date.now();

        guardarExamenes(examenes);

    }

}


/* ========================================
   MEZCLAR PREGUNTAS Y RESPUESTAS
======================================== */

function mezclar(lista) {

    const copia = [...lista];

    for (let i = copia.length - 1; i > 0; i--) {

        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [copia[i], copia[j]] =
            [copia[j], copia[i]];

    }

    return copia;

}


function prepararPreguntas(datos) {

    const configuracion = datos.configuracion;

    let preguntas = datos.preguntas.map(
        pregunta => ({
            ...pregunta,
            opciones: [...pregunta.opciones]
        })
    );

    if (configuracion.mezclarPreguntas) {

        preguntas = mezclar(preguntas);

    }

    preguntas = preguntas.slice(
        0,
        configuracion.totalPreguntas
    );

    if (configuracion.mezclarRespuestas) {

        preguntas = preguntas.map(
            pregunta => ({
                ...pregunta,
                opciones: mezclar(
                    pregunta.opciones
                )
            })
        );

    }

    return preguntas;

}


/* ========================================
   CALCULAR NIVEL DE RECOMPENSA
======================================== */

function obtenerNivel(datos, aciertos) {

    return datos.recompensa.niveles.find(
        nivel =>
            aciertos >= nivel.minimo &&
            aciertos <= nivel.maximo
    ) || null;

}


/* ========================================
   MONTAR EXAMEN
======================================== */

export function montarExamen(
    contenedor,
    opciones
) {

    const {

        datos,

        territorio,

        alAcabar = () => {},

        alCerrar = () => {}

    } = opciones;


    const textos = datos.textos;

    const configuracion = datos.configuracion;

    let preguntas = [];

    let respuestas = {};

    let preguntaActual = 0;

    let intentoId = null;

    let examenIniciado = false;

    let examenFinalizado = false;

    let cerrado = false;

    let resultadoActual = null;

    let intervalo = null;

    let dialogoPadre = null;

    let botonCerrarPadre = null;


    /* CONTENEDOR PRINCIPAL */

    const examen = crear(
        "section",
        "eg-examen"
    );

    contenedor.replaceChildren(examen);


    /* ========================================
       DETENER ACTUALIZACIÓN DEL RELOJ
    ======================================== */

    function detenerIntervalo() {

        if (intervalo !== null) {

            clearInterval(intervalo);

            intervalo = null;

        }

    }


    /* ========================================
       BOTÓN GENERAL
    ======================================== */

    function crearBoton(
        texto,
        clase,
        accion
    ) {

        const boton = crear(
            "button",
            clase,
            texto
        );

        boton.type = "button";

        boton.addEventListener(
            "click",
            accion
        );

        return boton;

    }


    /* ========================================
       CABECERA DEL EXAMEN
    ======================================== */

    function crearCabecera() {

        const cabecera = crear(
            "div",
            "eg-examen-cabecera"
        );

        const icono = crear(
            "img",
            "eg-examen-medallon"
        );

        icono.src = "img/sitios/templo.webp";

        icono.alt = "";

        icono.draggable = false;

        cabecera.append(

            icono,

            crear(
                "span",
                "eg-examen-subtitulo",
                datos.subtitulo
            ),

            crear(
                "h2",
                "eg-examen-titulo",
                datos.titulo
            )

        );

        return cabecera;

    }


    /* ========================================
       PANTALLA DE PRESENTACIÓN
    ======================================== */

    function mostrarInicio() {

        detenerIntervalo();

        examen.replaceChildren();

        examen.append(crearCabecera());

        const descripcion = crear(
            "p",
            "eg-examen-descripcion",
            datos.descripcion
        );

        examen.append(descripcion);


        /* INFORMACIÓN DEL EXAMEN */

        const informacion = crear(
            "div",
            "eg-examen-informacion"
        );

        const reglas = [

            [
                "📝",
                "Preguntas",
                configuracion.totalPreguntas
            ],

            [
                "🎯",
                "Aciertos necesarios",
                configuracion.minimoAciertos
            ],

            [
                "🔄",
                "Intentos cada 24 horas",
                configuracion.maximoIntentos
            ],

            [
                "⏳",
                "Tiempo",
                "Sin límite"
            ]

        ];

        for (const [icono, titulo, valor] of reglas) {

            const tarjeta = crear(
                "div",
                "eg-examen-regla"
            );

            tarjeta.append(

                crear(
                    "span",
                    "eg-examen-regla-icono",
                    icono
                ),

                crear(
                    "strong",
                    "",
                    String(valor)
                ),

                crear(
                    "span",
                    "",
                    titulo
                )

            );

            informacion.append(tarjeta);

        }

        examen.append(informacion);


        /* INTENTOS DISPONIBLES */

        const zonaIntentos = crear(
            "div",
            "eg-examen-intentos"
        );

        const contador = crear(
            "strong",
            "eg-examen-intentos-contador"
        );

        const aviso = crear(
            "p",
            "eg-examen-aviso"
        );

        aviso.setAttribute("role", "status");

        zonaIntentos.append(
            contador,
            aviso
        );

        examen.append(zonaIntentos);


        /* MEJOR RESULTADO ANTERIOR */

        const historial = obtenerHistorial(
            territorio
        );

        if (historial.mejorResultado) {

            const mejor = historial.mejorResultado;

            const zonaMejor = crear(
                "div",
                "eg-examen-mejor"
            );

            zonaMejor.append(

                crear(
                    "strong",
                    "",
                    "Tu mejor resultado"
                ),

                crear(
                    "p",
                    "",
                    `${mejor.aciertos} de ${mejor.total} aciertos`
                )

            );

            if (mejor.aprobado) {

                zonaMejor.append(

                    crear(
                        "span",
                        "eg-examen-mejor-nivel",
                        `✓ ${textos.examenCompletado}`
                    )

                );

            }

            examen.append(zonaMejor);

        }


        /* BOTÓN COMENZAR */

        const comenzar = crearBoton(

            textos.comenzar,

            "eg-examen-boton eg-examen-primario",

            comenzarExamen

        );

        examen.append(comenzar);


        /* ACTUALIZAR INTENTOS */

        function actualizarIntentos() {

            const disponibles =
                obtenerIntentosDisponibles(
                    territorio,
                    configuracion
                );

            contador.textContent =
                `${textos.intentosDisponibles}: ` +
                `${disponibles} de ` +
                `${configuracion.maximoIntentos}`;

            comenzar.disabled = disponibles === 0;

            if (disponibles === 0) {

                const restante =
                    obtenerProximoIntento(
                        territorio,
                        configuracion
                    );

                aviso.textContent =
                    `${textos.sinIntentos} ` +
                    `${textos.proximoIntento} ` +
                    `${formatearTiempo(restante)}.`;

            } else {

                aviso.textContent = "";

            }

        }

        actualizarIntentos();

        intervalo = setInterval(
            actualizarIntentos,
            1000
        );

    }


    /* ========================================
       COMENZAR EXAMEN
    ======================================== */

    function comenzarExamen() {

        if (cerrado || examenIniciado) return;

        preguntas = prepararPreguntas(datos);

        if (
            preguntas.length !==
            configuracion.totalPreguntas
        ) {

            alert(
                "No hay suficientes preguntas disponibles."
            );

            return;

        }

        intentoId = registrarIntento(
            territorio,
            configuracion
        );

        if (!intentoId) {

            alert(textos.errorGuardado);

            mostrarInicio();

            return;

        }

        detenerIntervalo();

        respuestas = {};

        preguntaActual = 0;

        examenIniciado = true;

        examenFinalizado = false;

        resultadoActual = null;

        mostrarPregunta();

    }


    /* ========================================
       NAVEGACIÓN ENTRE PREGUNTAS
    ======================================== */

    function crearNavegacion() {

        const navegacion = crear(
            "div",
            "eg-examen-navegacion"
        );

        preguntas.forEach((pregunta, indice) => {

            const boton = crearBoton(

                String(indice + 1),

                "eg-examen-numero",

                () => {

                    preguntaActual = indice;

                    mostrarPregunta();

                }

            );

            const respondida =
                Object.hasOwn(
                    respuestas,
                    pregunta.id
                );

            boton.classList.toggle(
                "eg-examen-respondida",
                respondida
            );

            boton.classList.toggle(
                "eg-examen-actual",
                indice === preguntaActual
            );

            boton.setAttribute(
                "aria-label",
                `${textos.pregunta} ${indice + 1}` +
                (respondida ? ", respondida" : "")
            );

            if (indice === preguntaActual) {

                boton.setAttribute(
                    "aria-current",
                    "step"
                );

            }

            navegacion.append(boton);

        });

        return navegacion;

    }


    /* ========================================
       MOSTRAR PREGUNTA
    ======================================== */

    function mostrarPregunta() {

        if (cerrado || examenFinalizado) return;

        examen.replaceChildren();

        const pregunta = preguntas[preguntaActual];

        const respondidas = Object.keys(
            respuestas
        ).length;


        /* CABECERA DE PROGRESO */

        const cabecera = crear(
            "div",
            "eg-examen-progreso-cabecera"
        );

        cabecera.append(

            crear(
                "strong",
                "",
                `${textos.pregunta} ` +
                `${preguntaActual + 1} ` +
                `${textos.de} ${preguntas.length}`
            ),

            crear(
                "span",
                "",
                `${respondidas}/${preguntas.length} respondidas`
            )

        );

        const barra = crear(
            "progress",
            "eg-examen-barra"
        );

        barra.max = preguntas.length;

        barra.value = respondidas;

        barra.setAttribute(
            "aria-label",
            "Preguntas respondidas"
        );

        examen.append(
            cabecera,
            barra,
            crearNavegacion()
        );


        /* ENUNCIADO */

        const ficha = crear(
            "fieldset",
            "eg-examen-pregunta"
        );

        const enunciado = crear(
            "legend",
            "eg-examen-enunciado",
            pregunta.enunciado
        );

        const categoria = crear(
            "span",
            "eg-examen-categoria",
            pregunta.categoria
        );

        ficha.append(
            enunciado,
            categoria
        );


        /* OPCIONES DE RESPUESTA */

        const lista = crear(
            "div",
            "eg-examen-opciones"
        );

        pregunta.opciones.forEach(
            (opcion, indice) => {

                const etiqueta = crear(
                    "label",
                    "eg-examen-opcion"
                );

                const entrada = crear("input");

                entrada.type = "radio";

                entrada.name =
                    `eg-examen-${pregunta.id}`;

                entrada.value = opcion.id;

                entrada.checked =
                    respuestas[pregunta.id] ===
                    opcion.id;

                etiqueta.classList.toggle(
                    "eg-examen-seleccionada",
                    entrada.checked
                );

                const letra = crear(
                    "span",
                    "eg-examen-letra",
                    String.fromCharCode(65 + indice)
                );

                letra.setAttribute(
                    "aria-hidden",
                    "true"
                );

                const texto = crear(
                    "span",
                    "eg-examen-opcion-texto",
                    opcion.texto
                );

                entrada.addEventListener(
                    "change",
                    () => {

                        respuestas[pregunta.id] =
                            opcion.id;

                        lista.querySelectorAll(
                            ".eg-examen-opcion"
                        ).forEach(elemento => {

                            elemento.classList.toggle(

                                "eg-examen-seleccionada",

                                elemento.querySelector(
                                    "input"
                                ).checked

                            );

                        });

                        actualizarProgresoPregunta();

                    }
                );

                etiqueta.append(
                    entrada,
                    letra,
                    texto
                );

                lista.append(etiqueta);

            }
        );

        ficha.append(lista);

        examen.append(ficha);


        /* BOTONES DE NAVEGACIÓN */

        const acciones = crear(
            "div",
            "eg-examen-acciones"
        );

        const anterior = crearBoton(

            `← ${textos.anterior}`,

            "eg-examen-boton eg-examen-secundario",

            () => {

                if (preguntaActual > 0) {

                    preguntaActual--;

                    mostrarPregunta();

                }

            }

        );

        anterior.disabled =
            preguntaActual === 0;

        const esUltima =
            preguntaActual === preguntas.length - 1;

        const siguiente = crearBoton(

            esUltima
                ? textos.finalizar
                : `${textos.siguiente} →`,

            "eg-examen-boton eg-examen-primario",

            () => {

                if (esUltima) {

                    finalizarExamen();

                } else {

                    preguntaActual++;

                    mostrarPregunta();

                }

            }

        );

        siguiente.disabled =
            !esUltima &&
            !Object.hasOwn(
                respuestas,
                pregunta.id
            );

        acciones.append(
            anterior,
            siguiente
        );

        examen.append(acciones);


        /* ACTUALIZAR SIN PERDER EL FOCO */

        function actualizarProgresoPregunta() {

            const totalRespondidas =
                Object.keys(respuestas).length;

            barra.value = totalRespondidas;

            cabecera.lastElementChild.textContent =
                `${totalRespondidas}/${preguntas.length} respondidas`;

            const navegacion = examen.querySelector(
                ".eg-examen-navegacion"
            );

            navegacion.replaceWith(
                crearNavegacion()
            );

            siguiente.disabled = false;

        }

    }


    /* ========================================
       CORREGIR EXAMEN
    ======================================== */

    function calcularResultado() {

        let aciertos = 0;

        const revision = preguntas.map(
            pregunta => {

                const respuesta =
                    respuestas[pregunta.id] || null;

                const correcta =
                    respuesta === pregunta.correcta;

                if (correcta) aciertos++;

                return {

                    id: pregunta.id,

                    enunciado: pregunta.enunciado,

                    respuesta,

                    respuestaCorrecta:
                        pregunta.correcta,

                    acertada: correcta,

                    opciones: pregunta.opciones,

                    explicacion:
                        pregunta.explicacion

                };

            }
        );

        const total = preguntas.length;

        const aprobado =
            aciertos >= configuracion.minimoAciertos;

        const nivel = obtenerNivel(
            datos,
            aciertos
        );

        return {

            territorio,

            aciertos,

            errores: total - aciertos,

            total,

            porcentaje: Math.round(
                aciertos / total * 100
            ),

            aprobado,

            nivel: nivel?.nivel || null,

            nombreNivel: nivel?.nombre || null,

            fecha: new Date().toISOString(),

            revision

        };

    }


    /* ========================================
       FINALIZAR EXAMEN
    ======================================== */

    function finalizarExamen() {

        if (examenFinalizado || cerrado) return;

        const pendientes = preguntas.filter(
            pregunta =>
                !Object.hasOwn(
                    respuestas,
                    pregunta.id
                )
        );

        if (pendientes.length > 0) {

            alert(textos.preguntasPendientes);

            preguntaActual = preguntas.findIndex(
                pregunta =>
                    !Object.hasOwn(
                        respuestas,
                        pregunta.id
                    )
            );

            mostrarPregunta();

            return;

        }

        if (!confirm(textos.confirmarFinalizacion)) {

            return;

        }

        const resultado = calcularResultado();

        const guardado = guardarResultado(
            territorio,
            intentoId,
            resultado
        );

        if (!guardado) {

            alert(textos.errorGuardado);

            return;

        }

        examenFinalizado = true;

        examenIniciado = false;

        resultadoActual = resultado;

        mostrarResultado(resultado);

        try {

            alAcabar(resultado);

        } catch (error) {

            console.error(
                "Error al comunicar el resultado:",
                error
            );

        }

    }


    /* ========================================
       PANTALLA DE RESULTADOS
    ======================================== */

    function mostrarResultado(resultado) {

        examen.replaceChildren();

        const tarjeta = crear(

            "div",

            resultado.aprobado

                ? "eg-examen-resultado eg-examen-aprobado"

                : "eg-examen-resultado eg-examen-suspendido"

        );

        const simbolo = crear(

            "div",

            "eg-examen-resultado-icono",

            resultado.aprobado ? "🏆" : "📜"

        );

        const titulo = crear(

            "h2",

            "",

            resultado.aprobado

                ? textos.aprobado

                : textos.suspendido

        );

        const nota = crear(

            "strong",

            "eg-examen-nota",

            `${resultado.aciertos}/${resultado.total}`

        );

        const mensaje = crear(

            "p",

            "",

            resultado.aprobado

                ? textos.mensajeAprobado

                : textos.mensajeSuspendido

        );

        tarjeta.append(
            simbolo,
            titulo,
            nota,
            mensaje
        );


        /* NIVEL CONSEGUIDO EN EL EXAMEN */

        if (resultado.aprobado) {

            const medalla = crear(

                "div",

                `eg-examen-medalla eg-examen-${resultado.nivel}`

            );

            const iconos = {

                bronce: "🥉",

                plata: "🥈",

                oro: "🥇"

            };

            medalla.append(

                crear(
                    "span",
                    "",
                    iconos[resultado.nivel] || "🏅"
                ),

                crear(
                    "strong",
                    "",
                    resultado.nombreNivel
                )

            );

            tarjeta.append(medalla);

        }

        examen.append(tarjeta);


        /* ESTADÍSTICAS */

        const estadisticas = crear(
            "div",
            "eg-examen-estadisticas"
        );

        const valores = [

            [
                textos.aciertos,
                resultado.aciertos,
                "eg-examen-dato-correcto"
            ],

            [
                textos.errores,
                resultado.errores,
                "eg-examen-dato-incorrecto"
            ],

            [
                "Porcentaje",
                `${resultado.porcentaje}%`,
                ""
            ]

        ];

        for (const [titulo, valor, clase] of valores) {

            const dato = crear(
                "div",
                `eg-examen-dato ${clase}`
            );

            dato.append(

                crear(
                    "strong",
                    "",
                    String(valor)
                ),

                crear(
                    "span",
                    "",
                    titulo
                )

            );

            estadisticas.append(dato);

        }

        examen.append(estadisticas);


        /* INTENTOS RESTANTES */

        const disponibles =
            obtenerIntentosDisponibles(
                territorio,
                configuracion
            );

        examen.append(

            crear(

                "p",

                "eg-examen-intentos-restantes",

                `${textos.intentosDisponibles}: ` +
                `${disponibles} de ` +
                `${configuracion.maximoIntentos}`

            )

        );


        /* ACCIONES */

        const acciones = crear(
            "div",
            "eg-examen-acciones-resultado"
        );

        acciones.append(

            crearBoton(

                textos.revisarRespuestas,

                "eg-examen-boton eg-examen-secundario",

                mostrarRevision

            )

        );

        if (
            disponibles > 0 &&
            resultado.aciertos < resultado.total
        ) {

            acciones.append(

                crearBoton(

                    textos.volverIntentar,

                    "eg-examen-boton eg-examen-primario",

                    mostrarInicio

                )

            );

        }

        acciones.append(

            crearBoton(

                textos.volverTerritorio,

                "eg-examen-boton eg-examen-secundario",

                () => alCerrar()

            )

        );

        examen.append(acciones);

    }


    /* ========================================
       REVISIÓN DE RESPUESTAS
    ======================================== */

    function mostrarRevision() {

        if (!resultadoActual) return;

        examen.replaceChildren();

        examen.append(

            crear(
                "h2",
                "eg-examen-revision-titulo",
                textos.revisarRespuestas
            )

        );

        const lista = crear(
            "div",
            "eg-examen-revision"
        );

        resultadoActual.revision.forEach(
            (pregunta, indice) => {

                const ficha = crear(

                    "article",

                    pregunta.acertada

                        ? "eg-examen-revision-ficha eg-examen-revision-correcta"

                        : "eg-examen-revision-ficha eg-examen-revision-incorrecta"

                );

                const titulo = crear(

                    "h3",

                    "",

                    `${pregunta.acertada ? "✓" : "✗"} ` +
                    `${indice + 1}. ${pregunta.enunciado}`

                );

                ficha.append(titulo);

                const respuestaUsuario =
                    pregunta.opciones.find(
                        opcion =>
                            opcion.id ===
                            pregunta.respuesta
                    );

                const respuestaCorrecta =
                    pregunta.opciones.find(
                        opcion =>
                            opcion.id ===
                            pregunta.respuestaCorrecta
                    );

                ficha.append(

                    crear(

                        "p",

                        "eg-examen-tu-respuesta",

                        `${textos.tuRespuesta}: ` +
                        `${respuestaUsuario?.texto || "Sin responder"}`

                    ),

                    crear(

                        "p",

                        "eg-examen-respuesta-correcta",

                        `${textos.respuestaCorrecta}: ` +
                        `${respuestaCorrecta?.texto || ""}`

                    ),

                    crear(

                        "p",

                        "eg-examen-explicacion",

                        pregunta.explicacion

                    )

                );

                lista.append(ficha);

            }
        );

        examen.append(lista);

        examen.append(

            crearBoton(

                textos.resultado,

                "eg-examen-boton eg-examen-primario",

                () => mostrarResultado(resultadoActual)

            )

        );

    }


    /* ========================================
       CONTROL DE SALIDA DEL EXAMEN
    ======================================== */

    function confirmarSalida() {

        if (
            examenIniciado &&
            !examenFinalizado
        ) {

            return confirm(
                textos.confirmarSalida
            );

        }

        return true;

    }


    function interceptarEscape(evento) {

        if (!confirmarSalida()) {

            evento.preventDefault();

        }

    }


    function interceptarCerrar(evento) {

        if (!confirmarSalida()) {

            evento.preventDefault();

            evento.stopImmediatePropagation();

        }

    }


    /* DETECTAR VENTANA DE ACTIVIDADES */

    dialogoPadre = contenedor.closest("dialog");

    if (dialogoPadre) {

        dialogoPadre.addEventListener(
            "cancel",
            interceptarEscape
        );

        botonCerrarPadre =
            dialogoPadre.querySelector(
                ".eg-actividad-cerrar"
            );

        botonCerrarPadre?.addEventListener(
            "click",
            interceptarCerrar,
            true
        );

    }


    /* ========================================
       LIMPIEZA DEL MÓDULO
    ======================================== */

    function cerrar() {

        if (cerrado) return;

        cerrado = true;

        detenerIntervalo();

        if (
            examenIniciado &&
            !examenFinalizado &&
            intentoId
        ) {

            registrarAbandono(
                territorio,
                intentoId
            );

        }

        dialogoPadre?.removeEventListener(
            "cancel",
            interceptarEscape
        );

        botonCerrarPadre?.removeEventListener(
            "click",
            interceptarCerrar,
            true
        );

        examen.remove();

    }


    /* ========================================
       ARRANQUE DEL EXAMEN
    ======================================== */

    mostrarInicio();


    /* INTERFAZ PÚBLICA DEL MÓDULO */

    return {

        cerrar,

        confirmarSalida

    };

}