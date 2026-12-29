import { montar as montarVozNilo } from "../juegos/voz-nilo/voz-nilo.js";
import { montar as montarMercader } from "../juegos/mercader/mercader.js";

import {
    actividadCompletada,
    completarActividad,
    lecturaCompletada,
    completarLectura,
    obtenerProgresoBiblioteca,
    registrarResultadoExamen,
    insigniaConseguida,
    videoCompletado,
    completarVideo,
    obtenerProgresoVideos
} from "./progreso.js?v=12";


/* ========================================
   CREACIÓN DE ELEMENTOS
======================================== */

function crear(tag, clase, texto) {

    const nodo = document.createElement(tag);

    if (clase) nodo.className = clase;

    if (texto != null) nodo.textContent = texto;

    return nodo;

}


/* ========================================
   BOTÓN DE COMPLETAR ACTIVIDAD
======================================== */

function mostrarBotonCompletar(
    contenedor,
    territorio,
    clave,
    textos
) {

    const zona = crear(
        "div",
        "eg-finalizar-actividad"
    );

    const mensaje = crear(
        "p",
        "eg-finalizar-mensaje"
    );

    mensaje.setAttribute("role", "status");

    const boton = crear(
        "button",
        "eg-boton-completar",
        textos.marcarCompletado ||
        "✓ Marcar como completado"
    );

    boton.type = "button";

    function actualizarEstado() {

        const completada = actividadCompletada(
            territorio.clave,
            clave
        );

        boton.disabled = completada;

        zona.classList.toggle(
            "eg-actividad-completada",
            completada
        );

        boton.textContent = completada
            ? textos.actividadCompletada ||
              "✓ Actividad completada"
            : textos.marcarCompletado ||
              "✓ Marcar como completado";

        mensaje.textContent = completada
            ? textos.progresoGuardado ||
              "Tu progreso se ha guardado correctamente."
            : textos.finalizarLectura ||
              "Cuando hayas terminado de leer, marca la actividad como completada.";

    }

    boton.addEventListener("click", () => {

        const guardado = completarActividad(
            territorio.clave,
            clave
        );

        if (!guardado) {

            mensaje.textContent =
                textos.errorProgreso ||
                "No se ha podido guardar el progreso.";

            return;

        }

        actualizarEstado();

    });

    zona.append(mensaje, boton);

    contenedor.append(zona);

    actualizarEstado();

}


/* ========================================
   OBTENER IDENTIFICADOR DE YOUTUBE
======================================== */

function obtenerIdYouTube(video) {

    const patron = /^[a-zA-Z0-9_-]{11}$/;

    if (
        typeof video.youtubeId === "string" &&
        patron.test(video.youtubeId)
    ) {

        return video.youtubeId;

    }

    if (!video.url) return null;

    try {

        const url = new URL(video.url);

        const dominio = url.hostname.toLowerCase();

        let id = null;

        if (dominio === "youtu.be") {

            id = url.pathname.split("/")[1];

        } else if (
            dominio === "youtube.com" ||
            dominio === "www.youtube.com" ||
            dominio === "m.youtube.com" ||
            dominio === "www.youtube-nocookie.com"
        ) {

            if (url.pathname === "/watch") {

                id = url.searchParams.get("v");

            } else if (
                url.pathname.startsWith("/embed/") ||
                url.pathname.startsWith("/shorts/")
            ) {

                id = url.pathname.split("/")[2];

            }

        }

        return id && patron.test(id)
            ? id
            : null;

    } catch (error) {

        return null;

    }

}


/* ========================================
   VÍDEOS FORMATIVOS
======================================== */

function mostrarVideos(
    contenedor,
    videos,
    textos,
    territorio
) {

    const lista = crear(
        "div",
        "eg-videos"
    );


    /* IDENTIFICADORES DE LOS VÍDEOS */

    const identificadores = videos.map(
        video => String(
            video.id ||
            video.youtubeId ||
            video.titulo
        )
    );


    /* CABECERA DE PROGRESO */

    const cabeceraProgreso = crear(
        "div",
        "eg-videos-progreso"
    );

    const contador = crear(
        "strong",
        "eg-videos-contador"
    );

    const barra = crear(
        "progress",
        "eg-videos-barra"
    );

    barra.max = 100;
    barra.value = 0;

    barra.setAttribute(
        "aria-label",
        textos.progresoVideos ||
        "Progreso de vídeos"
    );

    const mensaje = crear(
        "p",
        "eg-videos-mensaje"
    );

    mensaje.setAttribute("role", "status");

    cabeceraProgreso.append(
        contador,
        barra,
        mensaje
    );

    lista.append(cabeceraProgreso);


    /* ACTUALIZAR PROGRESO GENERAL */

    function actualizarProgreso() {

        const progreso = obtenerProgresoVideos(
            territorio.clave,
            identificadores
        );

        contador.textContent =
            `${progreso.completados} de ${progreso.total} ${
                textos.videosCompletados ||
                "vídeos abiertos"
            } · ${progreso.porcentaje}%`;

        barra.value = progreso.porcentaje;

        mensaje.textContent =
            progreso.estatuaCompletada
                ? textos.estatuaCompletada ||
                  "✓ Todos los vídeos completados"
                : textos.completarVideos ||
                  "Abre todos los vídeos para completar esta actividad.";

        cabeceraProgreso.classList.toggle(
            "eg-videos-completados",
            progreso.estatuaCompletada
        );

    }


    /* GENERAR FICHAS DE VÍDEO */

    for (const video of videos) {

        const id = String(
            video.id ||
            video.youtubeId ||
            video.titulo
        );

        const youtubeId = obtenerIdYouTube(video);

        const ficha = crear(
            "article",
            "eg-actividad-ficha eg-video-ficha"
        );


        /* CABECERA DEL VÍDEO */

        const cabecera = crear(
            "div",
            "eg-video-cabecera"
        );

        const informacion = crear(
            "div",
            "eg-video-informacion"
        );

        informacion.append(
            crear(
                "span",
                "eg-video-categoria",
                youtubeId ? "YouTube" : "Vídeo"
            ),
            crear(
                "h3",
                "",
                video.titulo
            )
        );


        /* CHECK INDIVIDUAL */

        const check = crear(
            "span",
            "eg-video-check",
            "✓"
        );

        check.hidden = true;

        check.setAttribute(
            "aria-label",
            textos.videoCompletado ||
            "Vídeo abierto"
        );

        cabecera.append(
            informacion,
            check
        );

        ficha.append(
            cabecera,
            crear(
                "p",
                "eg-video-descripcion",
                video.descripcion
            )
        );


        /* ESTADO DEL VÍDEO */

        const estado = crear(
            "span",
            "eg-video-estado"
        );

        estado.hidden = true;


        /* ACTUALIZAR CHECK INDIVIDUAL */

        function actualizarVideo() {

            const completado = videoCompletado(
                territorio.clave,
                id
            );

            check.hidden = !completado;

            estado.hidden = !completado;

            estado.textContent =
                textos.videoCompletado ||
                "✓ Vídeo abierto";

            ficha.classList.toggle(
                "eg-video-completado",
                completado
            );

        }


        /* REGISTRAR APERTURA DEL VÍDEO */

        function registrarVideo() {

            const guardado = completarVideo(
                territorio.clave,
                id,
                identificadores
            );

            if (!guardado) {

                mensaje.textContent =
                    textos.errorProgreso ||
                    "No se ha podido guardar el progreso.";

                return false;

            }

            actualizarVideo();

            actualizarProgreso();

            return true;

        }


        /* ========================================
           VÍDEOS DE YOUTUBE
        ======================================== */

        if (youtubeId) {

            const reproductor = crear(
                "div",
                "eg-video-reproductor"
            );


            /* BOTÓN PARA CARGAR EL REPRODUCTOR */

            const portada = crear(
                "button",
                "eg-video-portada"
            );

            portada.type = "button";

            portada.setAttribute(
                "aria-label",
                `${textos.abrirVideo || "Ver vídeo"}: ${video.titulo}`
            );


            /* MINIATURA DE YOUTUBE */

            const miniatura = crear(
                "img",
                "eg-video-miniatura"
            );

            miniatura.src =
                `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;

            miniatura.alt = "";

            miniatura.loading = "lazy";

            miniatura.draggable = false;

            miniatura.addEventListener("error", () => {

                miniatura.remove();

            }, { once: true });


            /* ICONO DE REPRODUCCIÓN */

            const play = crear(
                "span",
                "eg-video-play",
                "▶"
            );

            play.setAttribute(
                "aria-hidden",
                "true"
            );

            const etiqueta = crear(
                "span",
                "eg-video-etiqueta",
                textos.abrirVideo ||
                "Ver vídeo"
            );

            portada.append(
                miniatura,
                play,
                etiqueta
            );

            reproductor.append(portada);


            /* ABRIR VÍDEO INTEGRADO */

            portada.addEventListener("click", () => {

                const iframe = crear(
                    "iframe",
                    "eg-video-iframe"
                );

                iframe.src =
                    `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`;

                iframe.title = video.titulo;

                iframe.allow =
                    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";

                iframe.allowFullscreen = true;

                iframe.referrerPolicy =
                    "strict-origin-when-cross-origin";

                reproductor.replaceChildren(iframe);

                registrarVideo();

                iframe.focus();

            });


            /* ENLACE AL VÍDEO ORIGINAL */

            const acciones = crear(
                "div",
                "eg-video-acciones"
            );

            const abrirYouTube = crear(
                "a",
                "eg-video-enlace",
                textos.abrirYouTube ||
                "Ver en YouTube"
            );

            abrirYouTube.href =
                `https://www.youtube.com/watch?v=${youtubeId}`;

            abrirYouTube.target = "_blank";

            abrirYouTube.rel =
                "noopener noreferrer";

            abrirYouTube.addEventListener(
                "click",
                registrarVideo
            );

            acciones.append(
                abrirYouTube,
                estado
            );


            /* AVISO DE REPRODUCCIÓN */

            const aviso = crear(
                "p",
                "eg-video-aviso",
                textos.errorVideo ||
                "Si el vídeo no se reproduce, puedes abrirlo directamente en YouTube."
            );

            ficha.append(
                reproductor,
                acciones,
                aviso
            );

        }


        /* ========================================
           VÍDEOS LOCALES
        ======================================== */

        else if (video.archivo) {

            const reproductor = crear(
                "video",
                "eg-video-local"
            );

            reproductor.controls = true;

            reproductor.preload = "none";

            reproductor.playsInline = true;

            reproductor.src = video.archivo;

            reproductor.addEventListener(
                "play",
                registrarVideo
            );

            ficha.append(
                reproductor,
                estado
            );

        }


        /* ========================================
           VÍDEOS PENDIENTES
        ======================================== */

        else {

            ficha.append(
                crear(
                    "p",
                    "eg-actividad-pendiente",
                    textos.videoPendiente ||
                    "Vídeo pendiente de incorporar."
                )
            );

        }


        /* RECUPERAR PROGRESO GUARDADO */

        actualizarVideo();

        lista.append(ficha);

    }


    /* MOSTRAR TODOS LOS VÍDEOS */

    contenedor.append(lista);

    actualizarProgreso();

}


/* ========================================
   BIBLIOTECA Y RECURSOS
======================================== */

function mostrarRecursos(
    contenedor,
    recursos,
    textos,
    territorio
) {

    const biblioteca = crear(
        "div",
        "eg-biblioteca"
    );

    const identificadores = recursos.map(
        recurso => String(
            recurso.id || recurso.titulo
        )
    );


    /* CABECERA DE PROGRESO */

    const cabeceraProgreso = crear(
        "div",
        "eg-biblioteca-progreso"
    );

    const contador = crear(
        "strong",
        "eg-biblioteca-contador"
    );

    const barra = crear(
        "progress",
        "eg-biblioteca-barra"
    );

    barra.max = 100;
    barra.value = 0;

    barra.setAttribute(
        "aria-label",
        textos.progresoLectura ||
        "Progreso de lectura"
    );

    const mensaje = crear(
        "p",
        "eg-biblioteca-mensaje"
    );

    mensaje.setAttribute("role", "status");

    cabeceraProgreso.append(
        contador,
        barra,
        mensaje
    );

    biblioteca.append(cabeceraProgreso);


    /* ACTUALIZAR PROGRESO DE LA BIBLIOTECA */

    function actualizarProgreso() {

        const progreso = obtenerProgresoBiblioteca(
            territorio.clave,
            identificadores
        );

        contador.textContent =
            `${progreso.completadas} de ${progreso.total} ${
                textos.lecturasCompletadas ||
                "lecturas completadas"
            }`;

        barra.value = progreso.porcentaje;

        mensaje.textContent =
            progreso.bibliotecaCompletada
                ? textos.bibliotecaCompletada ||
                  "✓ Biblioteca completada"
                : textos.completarBiblioteca ||
                  "Completa todas las lecturas para conseguir el check.";

        cabeceraProgreso.classList.toggle(
            "eg-biblioteca-completada",
            progreso.bibliotecaCompletada
        );

    }


    /* GENERAR FICHAS DE LECTURA */

    for (const recurso of recursos) {

        const id = String(
            recurso.id || recurso.titulo
        );

        const ficha = crear(
            "article",
            "eg-recurso"
        );

        const cabecera = crear(
            "div",
            "eg-recurso-cabecera"
        );


        /* ICONO */

        const icono = crear(
            "img",
            "eg-recurso-icono"
        );

        icono.src = "img/sitios/biblioteca.webp";
        icono.alt = "";
        icono.draggable = false;


        /* INFORMACIÓN */

        const informacion = crear(
            "div",
            "eg-recurso-informacion"
        );

        informacion.append(
            crear(
                "span",
                "eg-recurso-categoria",
                recurso.categoria
            ),
            crear(
                "h3",
                "",
                recurso.titulo
            )
        );


        /* CHECK DE LECTURA */

        const check = crear(
            "span",
            "eg-recurso-check",
            "✓"
        );

        check.hidden = true;

        check.setAttribute(
            "aria-label",
            textos.lecturaCompletada ||
            "Lectura completada"
        );

        cabecera.append(
            icono,
            informacion,
            check
        );


        /* METADATOS */

        const metadatos = crear(
            "div",
            "eg-recurso-metadatos"
        );

        metadatos.append(
            crear("span", "", recurso.tipo),
            crear("span", "", recurso.duracion)
        );

        ficha.append(
            cabecera,
            metadatos,
            crear(
                "p",
                "",
                recurso.descripcion
            )
        );


        /* BOTÓN MARCAR COMO LEÍDO */

        const botonLeido = crear(
            "button",
            "eg-recurso-completar",
            textos.marcarLeido ||
            "Marcar como leído"
        );

        botonLeido.type = "button";


        /* ACTUALIZAR LECTURA */

        function actualizarLectura() {

            const leida = lecturaCompletada(
                territorio.clave,
                id
            );

            ficha.classList.toggle(
                "eg-recurso-completado",
                leida
            );

            check.hidden = !leida;

            botonLeido.disabled = leida;

            botonLeido.textContent = leida
                ? textos.lecturaCompletada ||
                  "✓ Lectura completada"
                : textos.marcarLeido ||
                  "Marcar como leído";

        }


        /* GUARDAR LECTURA */

        botonLeido.addEventListener("click", () => {

            const guardado = completarLectura(
                territorio.clave,
                id,
                identificadores
            );

            if (!guardado) {

                mensaje.textContent =
                    textos.errorProgreso ||
                    "No se ha podido guardar la lectura.";

                return;

            }

            actualizarLectura();

            actualizarProgreso();

        });


        /* CONTENIDO DESPLEGABLE */

        if (recurso.contenido?.length) {

            const desplegable = crear(
                "details",
                "eg-recurso-desplegable"
            );

            const resumen = crear(
                "summary",
                "eg-recurso-leer",
                textos.leerRecurso ||
                "Leer contenido"
            );

            const lectura = crear(
                "div",
                "eg-recurso-lectura"
            );

            for (const parrafo of recurso.contenido) {

                lectura.append(
                    crear("p", "", parrafo)
                );

            }

            lectura.append(botonLeido);

            desplegable.append(
                resumen,
                lectura
            );

            ficha.append(desplegable);

        }


        /* DOCUMENTOS PDF */

        if (recurso.archivo) {

            const acciones = crear(
                "div",
                "eg-recurso-acciones"
            );

            const abrir = crear(
                "a",
                "eg-recurso-boton",
                textos.abrirDocumento ||
                "Abrir documento"
            );

            abrir.href = recurso.archivo;
            abrir.target = "_blank";
            abrir.rel = "noopener noreferrer";

            const descargar = crear(
                "a",
                "eg-recurso-boton eg-recurso-secundario",
                textos.descargarDocumento ||
                "Descargar PDF"
            );

            descargar.href = recurso.archivo;
            descargar.download = "";

            acciones.append(
                abrir,
                descargar
            );

            if (!recurso.contenido?.length) {

                acciones.append(botonLeido);

            }

            ficha.append(acciones);

        }


        /* RECURSOS PENDIENTES */

        if (
            !recurso.contenido?.length &&
            !recurso.archivo
        ) {

            ficha.append(
                crear(
                    "p",
                    "eg-actividad-pendiente",
                    textos.recursoPendiente ||
                    "Documento pendiente de incorporar."
                )
            );

        }

        actualizarLectura();

        biblioteca.append(ficha);

    }

    contenedor.append(biblioteca);

    actualizarProgreso();

}


/* ========================================
   ORÁCULO - CONSEJOS Y CURIOSIDADES
======================================== */

function mostrarConsejos(
    contenedor,
    consejos,
    territorio,
    textos
) {

    const lista = crear(
        "div",
        "eg-oraculo-lista"
    );

    for (const consejo of consejos) {

        const tarjeta = crear(
            "article",
            "eg-oraculo-tarjeta"
        );

        const icono = crear(
            "span",
            "eg-oraculo-icono",
            consejo.icono
        );

        icono.setAttribute(
            "aria-hidden",
            "true"
        );

        const cuerpo = crear(
            "div",
            "eg-oraculo-texto"
        );

        cuerpo.append(
            crear(
                "span",
                "eg-oraculo-categoria",
                consejo.categoria
            ),
            crear(
                "h3",
                "",
                consejo.titulo
            ),
            crear(
                "p",
                "",
                consejo.texto
            )
        );

        tarjeta.append(
            icono,
            cuerpo
        );

        lista.append(tarjeta);

    }

    contenedor.append(lista);

    mostrarBotonCompletar(
        contenedor,
        territorio,
        "oraculo",
        textos
    );

}


/* ========================================
   MINIJUEGO DEL MERCADER
======================================== */

async function mostrarMercader(
    contenedor,
    territorio,
    control
) {

    const respuesta = await fetch(
        "datos/juegos/mercader.json",
        {
            signal: control.signal,
            cache: "no-store"
        }
    );

    if (!respuesta.ok) {

        throw new Error(
            "No se pudo cargar mercader.json"
        );

    }

    const datosJuego = await respuesta.json();

    if (control.signal.aborted) {

        return null;

    }

    const modo = "adulto";

    return montarMercader(
        contenedor,
        {

            juego: datosJuego,

            territorio: territorio.clave,

            modo: modo,

            rondas: datosJuego.rondas[modo],

            img: "img/juegos/",

            alAcabar(resultado) {

                if (control.signal.aborted) return;

                console.log(
                    "Minijuego completado:",
                    resultado
                );

                const guardado = completarActividad(
                    territorio.clave,
                    "arena",
                    resultado
                );

                if (!guardado) {

                    console.warn(
                        "No se pudo guardar el progreso del mercader."
                    );

                }

            }

        }
    );

}


/* ========================================
   MINIJUEGO LA VOZ DEL NILO
======================================== */

async function mostrarVozNilo(
    contenedor,
    territorio,
    control
) {

    const respuesta = await fetch(
        "datos/juegos/voz-nilo.json",
        {
            signal: control.signal,
            cache: "no-store"
        }
    );

    if (!respuesta.ok) {

        throw new Error(
            "No se pudo cargar voz-nilo.json"
        );

    }

    const datosJuego = await respuesta.json();

    if (control.signal.aborted) {

        return null;

    }

    const modo = "adulto";

    return montarVozNilo(
        contenedor,
        {

            juego: datosJuego,

            territorio: territorio.clave,

            modo: modo,

            rondas: datosJuego.rondas[modo],

            img: "img/juegos/",

            alAcabar(resultado) {

                if (control.signal.aborted) return;

                console.log(
                    "Minijuego de voz completado:",
                    resultado
                );

                const guardado = completarActividad(
                    territorio.clave,
                    "anfiteatro",
                    resultado
                );

                if (!guardado) {

                    console.warn(
                        "No se pudo guardar el progreso de La voz del Nilo."
                    );

                }

            }

        }
    );

}


/* ========================================
   CAREO FIERA - VERSIÓN ACTUALIZADA
======================================== */

async function mostrarCareo(
    contenedor,
    territorio,
    control
) {

    const [
        { montarCareo },
        { crearConectorFalso }
    ] = await Promise.all([

        import("../careo/careo.js?v=13"),

        import("../careo/conector-falso.js?v=13")

    ]);

    if (control.signal.aborted) {

        return null;

    }


    /* CARGAR DATOS DEL CAREO */

    const respuesta = await fetch(
        "datos/juegos/careo.json",
        {
            signal: control.signal,
            cache: "no-store"
        }
    );

    if (!respuesta.ok) {

        throw new Error(
            "No se pudo cargar careo.json"
        );

    }

    const datosCareo = await respuesta.json();

    if (control.signal.aborted) {

        return null;

    }


    /* VALIDAR TERRITORIO */

    if (!datosCareo.territorios?.[territorio.clave]) {

        throw new Error(
            "El careo de este territorio todavía no está disponible"
        );

    }


    /* CREAR CONECTOR SIMULADO */

    const conector = crearConectorFalso(
        datosCareo
    );


    /* MONTAR INTERFAZ */

    return montarCareo(
        contenedor,
        {

            territorio: territorio.clave,

            nivel: 1,

            conector: conector,

            datos: datosCareo,

            alAcabar(resultado) {

                if (control.signal.aborted) return;

                console.log(
                    "Careo FIERA completado:",
                    resultado
                );


                /* COMPLETAR LOS TRES CAREOS */

                if (resultado.todosSuperados) {

                    const guardado = completarActividad(
                        territorio.clave,
                        "puerta",
                        {
                            ...resultado,
                            simulado: true
                        }
                    );

                    if (guardado) {

                        console.log(
                            "Los tres careos del territorio han sido superados en modo de prueba."
                        );

                    } else {

                        console.warn(
                            "No se pudo guardar el progreso del careo."
                        );

                    }

                }

            }

        }
    );

}


/* ========================================
   EXAMEN FINAL DEL TERRITORIO
======================================== */

async function mostrarExamen(
    contenedor,
    territorio,
    control,
    dialogo
) {

    const [
        { montarExamen },
        respuesta
    ] = await Promise.all([

        import("../examen/examen.js?v=1"),

        fetch(
            `datos/examenes/${territorio.clave}.json`,
            {
                signal: control.signal,
                cache: "no-store"
            }
        )

    ]);

    if (!respuesta.ok) {

        throw new Error(
            "No se pudo cargar el examen del territorio."
        );

    }

    const datos = await respuesta.json();

    if (
        control.signal.aborted ||
        !dialogo.open
    ) {

        return null;

    }


    /* MONTAR INTERFAZ DEL EXAMEN */

    return montarExamen(
        contenedor,
        {

            datos,

            territorio: territorio.clave,


            /* GUARDAR RESULTADO */

            alAcabar(resultado) {

                if (control.signal.aborted) return;

                const guardado =
                    registrarResultadoExamen(
                        territorio.clave,
                        resultado
                    );

                const aviso = crear(
                    "p",
                    "eg-examen-aviso"
                );

                aviso.setAttribute(
                    "role",
                    "status"
                );

                if (!guardado) {

                    aviso.textContent =
                        datos.textos.errorGuardado;

                } else if (resultado.aprobado) {

                    aviso.textContent =
                        insigniaConseguida(
                            territorio.clave
                        )
                            ? datos.textos.insigniaConseguida
                            : datos.textos.careosPendientes;

                }

                if (aviso.textContent) {

                    contenedor.append(aviso);

                }

                console.log(
                    "Resultado del examen:",
                    resultado
                );

            },


            /* VOLVER AL TERRITORIO */

            alCerrar() {

                if (dialogo.open) {

                    dialogo.close();

                }

            }

        }
    );

}


/* ========================================
   VENTANA PRINCIPAL DE ACTIVIDADES
======================================== */

export async function montarActividad(
    contenedor,
    { territorio, clave, sitio, boton, interfaz }
) {

    const dialogo = document.createElement("dialog");


    /* IDENTIFICAR ACTIVIDAD */

    const esCareo = clave === "puerta";

    const esExamen = clave === "templo";

    dialogo.className = esCareo
        ? "eg-actividad eg-actividad-careo"
        : "eg-actividad";

    dialogo.setAttribute(
        "aria-labelledby",
        "eg-actividad-titulo"
    );

    let juegoActivo = null;


    /* CABECERA */

    const cabecera = crear(
        "header",
        "eg-actividad-cabecera"
    );

    const icono = crear(
        "img",
        "eg-actividad-medallon"
    );

    icono.src = `img/sitios/${clave}.webp`;
    icono.alt = "";

    const titulos = crear("div");

    const titulo = crear(
        "h2",
        "",
        sitio.nombre
    );

    titulo.id = "eg-actividad-titulo";

    titulos.append(
        crear(
            "p",
            "",
            interfaz.tipos?.[clave]?.nombre
        ),
        titulo
    );


    /* BOTÓN CERRAR */

    const cerrar = crear(
        "button",
        "eg-actividad-cerrar",
        "×"
    );

    cerrar.type = "button";

    cerrar.setAttribute(
        "aria-label",
        interfaz.textos?.cerrar || "Cerrar"
    );

    cabecera.append(
        icono,
        titulos,
        cerrar
    );


    /* CUERPO DE LA ACTIVIDAD */

    const cuerpo = crear(
        "div",
        "eg-actividad-cuerpo"
    );

    if (!esCareo && !esExamen) {

        cuerpo.append(
            crear(
                "p",
                "",
                sitio.frase
            )
        );

    }

    const contenido = crear("div");

    contenido.setAttribute(
        "aria-live",
        "polite"
    );

    cuerpo.append(contenido);

    dialogo.append(
        cabecera,
        cuerpo
    );


    /* CONTROL DE APERTURA Y CIERRE */

    const control = new AbortController();

    cerrar.addEventListener("click", () => {

        dialogo.close();

    });

    dialogo.addEventListener("close", () => {

        control.abort();


        /* DETENER VÍDEOS DE YOUTUBE */

        dialogo.querySelectorAll("iframe").forEach(
            iframe => iframe.remove()
        );


        /* DETENER VÍDEOS LOCALES */

        dialogo.querySelectorAll("video").forEach(
            video => {

                video.pause();

                video.removeAttribute("src");

                video.load();

            }
        );


        /* CERRAR MINIJUEGOS O EXAMEN */

        if (juegoActivo) {

            try {

                juegoActivo.cerrar?.();

            } catch (error) {

                console.error(
                    "Error al cerrar la actividad:",
                    error
                );

            }

            juegoActivo = null;

        }

        dialogo.remove();

        if (boton?.isConnected) {

            boton.focus();

        }

    }, { once: true });

    contenedor.append(dialogo);

    dialogo.showModal();

    cerrar.focus();


    /* CARGAR CONTENIDO DESDE JSON */

    try {

        const respuesta = await fetch(
            `datos/contenido/${territorio.clave}.json`,
            {
                signal: control.signal,
                cache: "no-store"
            }
        );

        if (!respuesta.ok) {

            throw new Error(
                "Contenido no disponible"
            );

        }

        const datos = await respuesta.json();

        if (
            !dialogo.open ||
            control.signal.aborted
        ) {

            return;

        }

        const actividad = datos.sitios?.[clave];

        const textos = datos.textos || {};

        if (!actividad) {

            contenido.textContent =
                interfaz.textos?.enDesarrollo || "";

            return;

        }


        /* ========================================
           EXAMEN FINAL
        ======================================== */

        if (esExamen) {

            const modulo = await mostrarExamen(
                contenido,
                territorio,
                control,
                dialogo
            );

            if (
                !dialogo.open ||
                control.signal.aborted
            ) {

                modulo?.cerrar?.();

                return;

            }

            juegoActivo = modulo;

            return;

        }


        /* DESCRIPCIÓN */

        if (actividad.descripcion && !esCareo) {

            contenido.append(
                crear(
                    "p",
                    "",
                    actividad.descripcion
                )
            );

        }


        /* ========================================
           VÍDEOS FORMATIVOS CON PROGRESO
        ======================================== */

        if (actividad.videos?.length) {

            mostrarVideos(
                contenido,
                actividad.videos,
                textos,
                territorio
            );

        }


        /* ========================================
           BIBLIOTECA CON PROGRESO
        ======================================== */

        if (actividad.recursos?.length) {

            mostrarRecursos(
                contenido,
                actividad.recursos,
                textos,
                territorio
            );

        }


        /* ========================================
           ORÁCULO
        ======================================== */

        if (actividad.consejos?.length) {

            mostrarConsejos(
                contenido,
                actividad.consejos,
                territorio,
                textos
            );

        }


        /* ========================================
           MINIJUEGO DEL MERCADER
        ======================================== */

        if (actividad.juego === "mercader") {

            const zonaJuego = crear(
                "div",
                "eg-zona-juego"
            );

            contenido.append(zonaJuego);

            const modulo = await mostrarMercader(
                zonaJuego,
                territorio,
                control
            );

            if (
                !dialogo.open ||
                control.signal.aborted
            ) {

                modulo?.cerrar?.();

                return;

            }

            juegoActivo = modulo;

        }


        /* ========================================
           MINIJUEGO LA VOZ DEL NILO
        ======================================== */

        if (actividad.juego === "voz-nilo") {

            const zonaJuego = crear(
                "div",
                "eg-zona-juego"
            );

            contenido.append(zonaJuego);

            const modulo = await mostrarVozNilo(
                zonaJuego,
                territorio,
                control
            );

            if (
                !dialogo.open ||
                control.signal.aborted
            ) {

                modulo?.cerrar?.();

                return;

            }

            juegoActivo = modulo;

        }


        /* ========================================
           CAREO FIERA
        ======================================== */

        if (actividad.juego === "careo") {

            const zonaCareo = crear(
                "div",
                "eg-zona-careo"
            );

            contenido.append(zonaCareo);

            const modulo = await mostrarCareo(
                zonaCareo,
                territorio,
                control
            );

            if (
                !dialogo.open ||
                control.signal.aborted
            ) {

                modulo?.cerrar?.();

                return;

            }

            juegoActivo = modulo;

        }


        /* ========================================
           ACTIVIDADES PENDIENTES
        ======================================== */

        if (actividad.aviso && !actividad.juego) {

            contenido.append(
                crear(
                    "p",
                    "eg-actividad-pendiente",
                    actividad.aviso
                )
            );

        }

    } catch (error) {

        if (
            error.name !== "AbortError" &&
            dialogo.open
        ) {

            console.error(
                "Error al cargar la actividad:",
                error
            );

            contenido.textContent =
                interfaz.textos?.enDesarrollo ||
                "No se ha podido cargar la actividad.";

        }

    }

}