/* ========================================
   CONECTOR SIMULADO DE FIERA
======================================== */

export function crearConectorFalso(datos) {

    let partida = null;


    /* ========================================
       SIMULAR TIEMPO DE RESPUESTA
    ======================================== */

    function esperar(ms) {

        return new Promise(resolve => {
            setTimeout(resolve, ms);
        });

    }


    /* ========================================
       SELECCIONAR ELEMENTO ALEATORIO
    ======================================== */

    function aleatorio(lista) {

        if (!Array.isArray(lista) || !lista.length) {
            return null;
        }

        return lista[
            Math.floor(Math.random() * lista.length)
        ];

    }


    /* ========================================
       OBTENER POSTURA CONTRARIA
    ======================================== */

    function posturaContraria(postura) {

        return postura === "favor"
            ? "contra"
            : "favor";

    }


    /* ========================================
       INICIAR CAREO
    ======================================== */

    async function empezar({
        territorio,
        nivel,
        pregunta,
        categoria,
        postura
    }) {

        const contenido = datos.territorios[territorio];

        if (!contenido) {

            throw new Error(
                "Territorio no disponible"
            );

        }

        const categorias = contenido.categorias;

        let preguntaElegida = null;
        let posturaElegida = null;


        /* ========================================
           CAREO 1
           EL ALUMNO ELIGE PREGUNTA Y POSTURA
        ======================================== */

        if (nivel === 1) {

            const preguntas = categorias.flatMap(
                item => item.preguntas
            );

            preguntaElegida = preguntas.find(
                item => item.id === pregunta
            );

            posturaElegida = postura;

        }


        /* ========================================
           CAREO 2
           EL ALUMNO ELIGE CATEGORÍA Y POSTURA
        ======================================== */

        else if (nivel === 2) {

            const categoriaElegida = categorias.find(
                item => item.id === categoria
            );

            if (categoriaElegida) {

                preguntaElegida = aleatorio(
                    categoriaElegida.preguntas
                );

            }

            posturaElegida = postura;

        }


        /* ========================================
           CAREO 3
           FIERA ELIGE TODO
        ======================================== */

        else if (nivel === 3) {

            const categoriaElegida = aleatorio(
                categorias
            );

            if (categoriaElegida) {

                preguntaElegida = aleatorio(
                    categoriaElegida.preguntas
                );

            }

            posturaElegida = aleatorio([
                "favor",
                "contra"
            ]);

        }


        /* VALIDAR PREGUNTA */

        if (!preguntaElegida) {

            throw new Error(
                "No se ha seleccionado una pregunta válida"
            );

        }


        /* VALIDAR POSTURA */

        if (
            posturaElegida !== "favor" &&
            posturaElegida !== "contra"
        ) {

            posturaElegida = "favor";

        }


        /* VALIDAR CONFIGURACIÓN DE TURNOS */

        if (
            !Array.isArray(datos.turnos) ||
            datos.turnos.length !==
                datos.configuracion.turnos
        ) {

            throw new Error(
                "La configuración de turnos no es válida"
            );

        }


        /* ========================================
           CREAR PARTIDA
        ======================================== */

        partida = {

            territorio,

            nivel,

            preguntaId: preguntaElegida.id,

            pregunta: preguntaElegida.texto,

            datosPregunta: preguntaElegida,

            postura: posturaElegida,

            posturaFiera: posturaContraria(
                posturaElegida
            ),

            turno: 0,

            respuestas: [],

            respuestasFiera: [],

            historial: [],

            gana: false,

            procesando: false

        };


        /* DEVOLVER CONFIGURACIÓN */

        return {

            preguntaId: partida.preguntaId,

            pregunta: partida.pregunta,

            postura: partida.postura,

            posturaFiera: partida.posturaFiera,

            totalTurnos: datos.configuracion.turnos,

            turnoActual: obtenerTurnoActual()

        };

    }


    /* ========================================
       OBTENER INFORMACIÓN DEL TURNO ACTUAL
    ======================================== */

    function obtenerTurnoActual() {

        if (!partida) {
            return null;
        }

        if (
            partida.turno >=
            datos.configuracion.turnos
        ) {
            return null;
        }

        const configuracionTurno =
            datos.turnos[partida.turno];

        if (!configuracionTurno) {
            return null;
        }


        /* IDENTIFICAR QUIÉN INTERVIENE */

        const esUsuario =
            configuracionTurno.postura ===
            partida.postura;


        /* DEVOLVER INFORMACIÓN DEL TURNO */

        return {

            id: configuracionTurno.id,

            numero: partida.turno + 1,

            nombre: configuracionTurno.nombre,

            postura: configuracionTurno.postura,

            tipo: configuracionTurno.tipo ||
                (partida.turno < 2
                    ? "exposicion"
                    : "replica"),

            instruccion:
                configuracionTurno.instruccion,

            participante: esUsuario
                ? "usuario"
                : "fiera",

            esUsuario,

            esFiera: !esUsuario

        };

    }


    /* ========================================
       OBTENER RESPUESTA ESPECÍFICA DE FIERA
    ======================================== */

    function obtenerRespuestaFiera(actual, turnoActual) {

        const respuestas =
            actual.datosPregunta.respuestasFiera;


        /* RESPUESTA SEGÚN POSTURA Y TIPO */

        const respuestaEspecifica =
            respuestas?.[actual.posturaFiera]
                ?.[turnoActual.tipo];


        if (
            typeof respuestaEspecifica === "string" &&
            respuestaEspecifica.trim()
        ) {

            return respuestaEspecifica;

        }


        /* RESPUESTA GENÉRICA DE RESPALDO */

        const respuestasGenericas =
            datos.simulacion?.respuestas || [];

        if (respuestasGenericas.length) {

            return respuestasGenericas[
                actual.respuestasFiera.length %
                respuestasGenericas.length
            ];

        }


        /* RESPUESTA DE EMERGENCIA */

        return "Debemos considerar otros argumentos y analizar las consecuencias de esta postura.";

    }


    /* ========================================
       COMPROBAR VICTORIA SIMULADA
    ======================================== */

    function comprobarVictoria(actual, respuesta) {

        const palabraVictoria = String(
            datos.configuracion.palabraVictoria ||
            "GANO"
        ).toUpperCase();

        const palabras = respuesta
            .toUpperCase()
            .split(/[^\p{L}\p{N}]+/u);

        if (palabras.includes(palabraVictoria)) {

            actual.gana = true;

        }

    }


    /* ========================================
       REGISTRAR INTERVENCIÓN
    ======================================== */

    function registrarIntervencion(
        actual,
        turnoActual,
        texto
    ) {

        const intervencion = {

            turno: turnoActual.numero,

            nombre: turnoActual.nombre,

            participante: turnoActual.participante,

            postura: turnoActual.postura,

            tipo: turnoActual.tipo,

            texto,

            fecha: new Date().toISOString()

        };

        actual.historial.push(intervencion);

        return intervencion;

    }


    /* ========================================
       PROCESAR TURNO
    ======================================== */

    async function turno({
        texto,
        audio,
        participante
    } = {}) {

        const actual = partida;


        /* COMPROBAR PARTIDA */

        if (!actual) {

            throw new Error(
                "No hay ningún careo iniciado"
            );

        }


        /* EVITAR PROCESAMIENTO DUPLICADO */

        if (actual.procesando) {

            throw new Error(
                "Ya hay un turno en procesamiento"
            );

        }


        /* COMPROBAR QUE EL CAREO SIGUE ACTIVO */

        if (
            actual.turno >=
            datos.configuracion.turnos
        ) {

            throw new Error(
                "El careo ya ha terminado"
            );

        }


        /* OBTENER TURNO */

        const turnoActual = obtenerTurnoActual();

        if (!turnoActual) {

            throw new Error(
                "No se ha encontrado el turno actual"
            );

        }


        /* VALIDAR PARTICIPANTE */

        if (
            participante &&
            participante !== turnoActual.participante
        ) {

            throw new Error(
                "No es el turno de este participante"
            );

        }

        if (
            turnoActual.esFiera &&
            (String(texto ?? "").trim() || audio)
        ) {

            throw new Error(
                "El usuario no puede intervenir durante el turno de FIERA"
            );

        }


        actual.procesando = true;

        try {

            let textoUsuario = null;
            let textoFiera = null;
            let intervencion = null;


            /* ========================================
               TURNO DEL USUARIO
            ======================================== */

            if (turnoActual.esUsuario) {

                const respuesta = String(
                    texto ?? ""
                ).trim();


                /* GUARDAR ARGUMENTO DEL USUARIO */

                textoUsuario = respuesta;

                actual.respuestas.push(respuesta);


                /* COMPROBAR VICTORIA DE PRUEBA */

                comprobarVictoria(
                    actual,
                    respuesta
                );


                /* REGISTRAR INTERVENCIÓN */

                intervencion = registrarIntervencion(
                    actual,
                    turnoActual,
                    respuesta
                );

            }


            /* ========================================
               TURNO AUTOMÁTICO DE FIERA
            ======================================== */

            else {

                textoFiera = obtenerRespuestaFiera(
                    actual,
                    turnoActual
                );


                /* SIMULAR QUE FIERA ESTÁ PENSANDO */

                await esperar(
                    datos.configuracion.esperaSimuladaMs
                );


                /* COMPROBAR QUE NO SE HA CANCELADO */

                if (partida !== actual) {

                    throw new Error(
                        "El careo ha sido cancelado"
                    );

                }


                /* GUARDAR RESPUESTA DE FIERA */

                actual.respuestasFiera.push(
                    textoFiera
                );


                /* REGISTRAR INTERVENCIÓN */

                intervencion = registrarIntervencion(
                    actual,
                    turnoActual,
                    textoFiera
                );

            }


            /* ========================================
               AVANZAR AL SIGUIENTE TURNO
            ======================================== */

            actual.turno++;

            const terminado =
                actual.turno >=
                datos.configuracion.turnos;


            /* ========================================
               DEVOLVER INFORMACIÓN
            ======================================== */

            return {

                participante:
                    turnoActual.participante,

                turno: turnoActual.numero,

                postura: turnoActual.postura,

                tipo: turnoActual.tipo,

                textoUsuario,

                textoFiera,

                audioFiera: null,

                intervencion: {
                    ...intervencion
                },

                siguienteTurno: terminado
                    ? null
                    : obtenerTurnoActual(),

                terminado,

                historial: actual.historial.map(
                    item => ({ ...item })
                )

            };

        } finally {

            actual.procesando = false;

        }

    }


    /* ========================================
       PROCESAR TURNO DEL USUARIO
    ======================================== */

    async function turnoUsuario({
        texto,
        audio
    } = {}) {

        return turno({

            texto,

            audio,

            participante: "usuario"

        });

    }


    /* ========================================
       PROCESAR TURNO AUTOMÁTICO DE FIERA
    ======================================== */

    async function turnoFiera() {

        return turno({

            participante: "fiera"

        });

    }


    /* ========================================
       OBTENER HISTORIAL DEL DEBATE
    ======================================== */

    function obtenerHistorial() {

        if (!partida) {
            return [];
        }

        return partida.historial.map(
            item => ({ ...item })
        );

    }


    /* ========================================
       OBTENER ESTADO DEL CAREO
    ======================================== */

    function obtenerEstado() {

        if (!partida) {
            return null;
        }

        return {

            territorio: partida.territorio,

            nivel: partida.nivel,

            pregunta: partida.pregunta,

            preguntaId: partida.preguntaId,

            postura: partida.postura,

            posturaFiera: partida.posturaFiera,

            turnosCompletados: partida.turno,

            totalTurnos:
                datos.configuracion.turnos,

            turnoActual: obtenerTurnoActual(),

            terminado:
                partida.turno >=
                datos.configuracion.turnos,

            procesando: partida.procesando,

            historial: obtenerHistorial()

        };

    }


    /* ========================================
       RESULTADO FINAL
    ======================================== */

    async function resultado() {

        if (!partida) {

            throw new Error(
                "No hay ningún careo iniciado"
            );

        }

        if (
            partida.turno <
            datos.configuracion.turnos
        ) {

            throw new Error(
                "El careo todavía no ha terminado"
            );

        }


        /* ELEGIR RESULTADO SIMULADO */

        const evaluacion = partida.gana
            ? datos.simulacion.victoria
            : datos.simulacion.derrota;


        /* DEVOLVER EVALUACIÓN */

        return {

            gana: evaluacion.gana,

            notas: {
                ...evaluacion.notas
            },

            veredicto: evaluacion.veredicto,

            pregunta: partida.pregunta,

            postura: partida.postura,

            posturaFiera: partida.posturaFiera,

            historial: obtenerHistorial(),

            simulado: true

        };

    }


    /* ========================================
       REINICIAR CAREO
    ======================================== */

    function reiniciar() {

        partida = null;

    }


    /* ========================================
       FUNCIONES PÚBLICAS
    ======================================== */

    return {

        empezar,

        turno,

        turnoUsuario,

        turnoFiera,

        obtenerTurnoActual,

        obtenerHistorial,

        obtenerEstado,

        resultado,

        reiniciar

    };

}