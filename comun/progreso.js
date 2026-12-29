/* ========================================
   SISTEMA DE PROGRESO DE EGIPTO
======================================== */

const CLAVE_PROGRESO = "eg_progreso_v1";


/* ========================================
   CARGAR PROGRESO
======================================== */

export function cargarProgreso() {

    try {

        const guardado = localStorage.getItem(CLAVE_PROGRESO);

        const progreso = guardado
            ? JSON.parse(guardado)
            : {};

        return progreso &&
            typeof progreso === "object" &&
            !Array.isArray(progreso)
            ? progreso
            : {};

    } catch (error) {

        console.error("Error al cargar el progreso:", error);

        return {};

    }

}


/* ========================================
   GUARDAR PROGRESO
======================================== */

function guardarProgreso(progreso) {

    try {

        localStorage.setItem(
            CLAVE_PROGRESO,
            JSON.stringify(progreso)
        );

        return true;

    } catch (error) {

        console.error("Error al guardar el progreso:", error);

        return false;

    }

}


/* ========================================
   NOTIFICAR CAMBIOS
======================================== */

function notificarProgreso(
    territorio,
    actividad,
    resultado = null
) {

    document.dispatchEvent(

        new CustomEvent("eg-progreso-actualizado", {

            detail: {
                territorio,
                actividad,
                resultado
            }

        })

    );

}


/* ========================================
   CONSULTAR UNA ACTIVIDAD
======================================== */

export function actividadCompletada(
    territorio,
    actividad
) {

    const progreso = cargarProgreso();

    return progreso[territorio]
        ?.[actividad]?.completada === true;

}


/* ========================================
   COMPLETAR UNA ACTIVIDAD
======================================== */

export function completarActividad(
    territorio,
    actividad,
    resultado = null
) {

    const progreso = cargarProgreso();

    if (!progreso[territorio]) {

        progreso[territorio] = {};

    }


    /* EVITAR DUPLICADOS */

    if (progreso[territorio][actividad]?.completada) {

        return true;

    }


    /* REGISTRAR ACTIVIDAD */

    progreso[territorio][actividad] = {

        ...progreso[territorio][actividad],

        completada: true,

        fecha: new Date().toISOString(),

        resultado: resultado

    };


    /* COMPROBAR INSIGNIA */

    actualizarInsigniaInterna(
        progreso,
        territorio
    );


    /* GUARDAR LOS DATOS */

    const guardado = guardarProgreso(progreso);

    if (!guardado) {

        return false;

    }


    /* NOTIFICAR A LA INTERFAZ */

    notificarProgreso(
        territorio,
        actividad,
        resultado
    );

    return true;

}


/* ========================================
   PROGRESO DE UN TERRITORIO
======================================== */

export function obtenerProgresoTerritorio(
    territorio,
    actividades = [
        "estatua",
        "biblioteca",
        "arena",
        "anfiteatro",
        "oraculo",
        "puerta",
        "templo"
    ]
) {

    const progreso = cargarProgreso();

    const datos = progreso[territorio] || {};

    const completadas = actividades.filter(
        actividad =>
            datos[actividad]?.completada === true
    ).length;

    const total = actividades.length;

    const porcentaje = total > 0
        ? Math.round((completadas / total) * 100)
        : 0;

    return {
        completadas,
        total,
        porcentaje
    };

}


/* ========================================
   CONSULTAR RESULTADO DE UNA ACTIVIDAD
======================================== */

export function obtenerResultado(
    territorio,
    actividad
) {

    const progreso = cargarProgreso();

    return progreso[territorio]
        ?.[actividad]?.resultado ?? null;

}


/* ========================================
   ESTATUA - CONSULTAR VÍDEOS ABIERTOS
======================================== */

export function obtenerVideos(territorio) {

    const progreso = cargarProgreso();

    const videos = progreso[territorio]
        ?.estatua?.videos;

    return Array.isArray(videos)
        ? videos
        : [];

}


/* ========================================
   COMPROBAR SI UN VÍDEO ESTÁ COMPLETADO
======================================== */

export function videoCompletado(
    territorio,
    video
) {

    const videos = obtenerVideos(territorio);

    return videos.includes(String(video));

}


/* ========================================
   PROGRESO INDIVIDUAL DE LOS VÍDEOS
======================================== */

export function obtenerProgresoVideos(
    territorio,
    videosDisponibles = []
) {

    const videos = obtenerVideos(territorio);

    const disponibles = [
        ...new Set(
            videosDisponibles.map(String)
        )
    ];

    const completados = disponibles.filter(
        video => videos.includes(video)
    ).length;

    const total = disponibles.length;

    const porcentaje = total > 0
        ? Math.round((completados / total) * 100)
        : 0;

    return {

        completados,

        total,

        porcentaje,

        estatuaCompletada:
            total > 0 &&
            completados === total

    };

}


/* ========================================
   REGISTRAR APERTURA DE UN VÍDEO
======================================== */

export function completarVideo(
    territorio,
    video,
    videosDisponibles = []
) {

    const identificador = String(video);

    const disponibles = [
        ...new Set(
            videosDisponibles.map(String)
        )
    ];


    /* VALIDAR EL VÍDEO */

    if (!disponibles.includes(identificador)) {

        return false;

    }


    /* CARGAR PROGRESO ACTUAL */

    const progreso = cargarProgreso();

    if (!progreso[territorio]) {

        progreso[territorio] = {};

    }


    /* INICIALIZAR ACTIVIDAD DE VÍDEOS */

    if (!progreso[territorio].estatua) {

        progreso[territorio].estatua = {

            completada: false,

            videos: []

        };

    }

    const estatua = progreso[territorio].estatua;


    /* RECUPERAR VÍDEOS GUARDADOS */

    if (!Array.isArray(estatua.videos)) {

        estatua.videos = [];

    }


    /* EVITAR VÍDEOS DUPLICADOS */

    if (!estatua.videos.includes(identificador)) {

        estatua.videos.push(identificador);

    }


    /* CALCULAR PROGRESO TOTAL */

    const completados = disponibles.filter(
        id => estatua.videos.includes(id)
    ).length;

    const total = disponibles.length;

    const todosAbiertos =
        total > 0 &&
        completados === total;


    /* COMPLETAR EL COLOSO DEL SABIO */

    if (todosAbiertos && !estatua.completada) {

        estatua.completada = true;

        estatua.fecha = new Date().toISOString();

    }


    /* GUARDAR RESULTADO */

    estatua.resultado = {

        videosCompletados: completados,

        totalVideos: total,

        porcentaje: total > 0
            ? Math.round((completados / total) * 100)
            : 0

    };


    /* GUARDAR PROGRESO */

    const guardado = guardarProgreso(progreso);

    if (!guardado) {

        return false;

    }


    /* ACTUALIZAR LA INTERFAZ */

    notificarProgreso(
        territorio,
        "estatua",
        estatua.resultado
    );

    return true;

}


/* ========================================
   BIBLIOTECA - CONSULTAR LECTURAS
======================================== */

export function obtenerLecturas(territorio) {

    const progreso = cargarProgreso();

    const lecturas = progreso[territorio]
        ?.biblioteca?.lecturas;

    return Array.isArray(lecturas)
        ? lecturas
        : [];

}


/* ========================================
   COMPROBAR SI UNA LECTURA ESTÁ COMPLETADA
======================================== */

export function lecturaCompletada(
    territorio,
    lectura
) {

    const lecturas = obtenerLecturas(territorio);

    return lecturas.includes(String(lectura));

}


/* ========================================
   PROGRESO INDIVIDUAL DE LA BIBLIOTECA
======================================== */

export function obtenerProgresoBiblioteca(
    territorio,
    lecturasDisponibles = []
) {

    const lecturas = obtenerLecturas(territorio);

    const disponibles = [
        ...new Set(
            lecturasDisponibles.map(String)
        )
    ];

    const completadas = disponibles.filter(
        lectura => lecturas.includes(lectura)
    ).length;

    const total = disponibles.length;

    const porcentaje = total > 0
        ? Math.round((completadas / total) * 100)
        : 0;

    return {

        completadas,

        total,

        porcentaje,

        bibliotecaCompletada:
            total > 0 &&
            completadas === total

    };

}


/* ========================================
   MARCAR UNA LECTURA COMO COMPLETADA
======================================== */

export function completarLectura(
    territorio,
    lectura,
    lecturasDisponibles = []
) {

    const identificador = String(lectura);

    const disponibles = [
        ...new Set(
            lecturasDisponibles.map(String)
        )
    ];


    /* VALIDAR LA LECTURA */

    if (!disponibles.includes(identificador)) {

        return false;

    }


    /* CARGAR PROGRESO ACTUAL */

    const progreso = cargarProgreso();

    if (!progreso[territorio]) {

        progreso[territorio] = {};

    }

    if (!progreso[territorio].biblioteca) {

        progreso[territorio].biblioteca = {

            completada: false,

            lecturas: []

        };

    }

    const biblioteca =
        progreso[territorio].biblioteca;


    /* RECUPERAR LECTURAS GUARDADAS */

    if (!Array.isArray(biblioteca.lecturas)) {

        biblioteca.lecturas = [];

    }


    /* EVITAR LECTURAS DUPLICADAS */

    if (!biblioteca.lecturas.includes(identificador)) {

        biblioteca.lecturas.push(identificador);

    }


    /* COMPROBAR EL PROGRESO TOTAL */

    const completadas = disponibles.filter(
        id => biblioteca.lecturas.includes(id)
    ).length;

    const total = disponibles.length;

    const todasLeidas =
        total > 0 &&
        completadas === total;


    /* COMPLETAR LA BIBLIOTECA */

    if (todasLeidas && !biblioteca.completada) {

        biblioteca.completada = true;

        biblioteca.fecha = new Date().toISOString();

    }


    /* GUARDAR RESULTADO */

    biblioteca.resultado = {

        lecturasCompletadas: completadas,

        totalLecturas: total,

        porcentaje: total > 0
            ? Math.round((completadas / total) * 100)
            : 0

    };


    /* GUARDAR PROGRESO */

    const guardado = guardarProgreso(progreso);

    if (!guardado) {

        return false;

    }


    /* ACTUALIZAR LA INTERFAZ */

    notificarProgreso(
        territorio,
        "biblioteca",
        biblioteca.resultado
    );

    return true;

}


/* ========================================
   EXAMEN - CALCULAR NIVEL
======================================== */

function calcularNivelExamen(aciertos) {

    if (aciertos === 12) {

        return "oro";

    }

    if (aciertos === 11) {

        return "plata";

    }

    if (aciertos >= 9) {

        return "bronce";

    }

    return null;

}


/* ========================================
   EXAMEN - REGISTRAR RESULTADO
======================================== */

export function registrarResultadoExamen(
    territorio,
    resultado
) {

    if (
        !resultado ||
        !Number.isInteger(resultado.aciertos) ||
        resultado.total !== 12 ||
        resultado.aciertos < 0 ||
        resultado.aciertos > resultado.total
    ) {

        return false;

    }


    /* VALIDAR RESULTADO */

    const aprobado = resultado.aciertos >= 9;

    const nivel = calcularNivelExamen(
        resultado.aciertos
    );

    const nombresNiveles = {

        bronce: "Bronce",

        plata: "Plata",

        oro: "Oro"

    };

    const resultadoValidado = {

        ...resultado,

        territorio,

        aprobado,

        nivel,

        nombreNivel:
            nombresNiveles[nivel] || null,

        errores:
            resultado.total - resultado.aciertos,

        porcentaje: Math.round(
            resultado.aciertos /
            resultado.total * 100
        )

    };


    /* RECUPERAR PROGRESO */

    const progreso = cargarProgreso();

    if (!progreso[territorio]) {

        progreso[territorio] = {};

    }

    const datos = progreso[territorio];


    /* INICIALIZAR TEMPLO */

    if (!datos.templo) {

        datos.templo = {

            completada: false,

            fecha: null,

            resultado: null,

            mejorResultado: null,

            ultimoResultado: null

        };

    }

    const templo = datos.templo;


    /* GUARDAR ÚLTIMO RESULTADO */

    templo.ultimoResultado = resultadoValidado;


    /* CONSERVAR EL MEJOR RESULTADO */

    const mejorAnterior =
        templo.mejorResultado ||
        templo.resultado;

    if (
        !mejorAnterior ||
        resultadoValidado.aciertos >
        mejorAnterior.aciertos
    ) {

        templo.mejorResultado = resultadoValidado;

    } else {

        templo.mejorResultado = mejorAnterior;

    }


    /* RESULTADO PRINCIPAL */

    templo.resultado = templo.mejorResultado;


    /* MARCAR EXAMEN COMO SUPERADO */

    if (aprobado && !templo.completada) {

        templo.completada = true;

        templo.fecha = new Date().toISOString();

    }


    /* COMPROBAR INSIGNIA */

    actualizarInsigniaInterna(
        progreso,
        territorio
    );


    /* GUARDAR PROGRESO */

    const guardado = guardarProgreso(progreso);

    if (!guardado) {

        return false;

    }


    /* NOTIFICAR CAMBIOS */

    notificarProgreso(
        territorio,
        "templo",
        resultadoValidado
    );

    return true;

}


/* ========================================
   EXAMEN - CONSULTAR MEJOR RESULTADO
======================================== */

export function obtenerMejorResultadoExamen(
    territorio
) {

    const progreso = cargarProgreso();

    const templo = progreso[territorio]?.templo;

    return templo?.mejorResultado ||
        templo?.resultado ||
        null;

}


/* ========================================
   EXAMEN - CONSULTAR ÚLTIMO RESULTADO
======================================== */

export function obtenerUltimoResultadoExamen(
    territorio
) {

    const progreso = cargarProgreso();

    return progreso[territorio]
        ?.templo?.ultimoResultado ?? null;

}


/* ========================================
   COMPROBAR SI EL EXAMEN ESTÁ SUPERADO
======================================== */

export function examenSuperado(territorio) {

    return actividadCompletada(
        territorio,
        "templo"
    );

}


/* ========================================
   COMPROBAR SI LOS CAREOS ESTÁN SUPERADOS
======================================== */

export function careosSuperados(territorio) {

    const progreso = cargarProgreso();

    const puerta = progreso[territorio]?.puerta;

    return puerta?.completada === true;

}


/* ========================================
   ACTUALIZAR INSIGNIA INTERNAMENTE
======================================== */

function actualizarInsigniaInterna(
    progreso,
    territorio
) {

    const datos = progreso[territorio];

    if (!datos) return false;


    /* REQUISITOS OBLIGATORIOS */

    const examenAprobado =
        datos.templo?.completada === true;

    const careosAprobados =
        datos.puerta?.completada === true;

    if (!examenAprobado || !careosAprobados) {

        return false;

    }


    /* RECUPERAR MEJOR RESULTADO */

    const resultado =
        datos.templo.mejorResultado ||
        datos.templo.resultado;

    if (!resultado) return false;

    const nivel = calcularNivelExamen(
        resultado.aciertos
    );

    if (!nivel) return false;


    /* CREAR O ACTUALIZAR INSIGNIA */

    const insigniaAnterior = datos.insignia || {};

    datos.insignia = {

        ...insigniaAnterior,

        conseguida: true,

        nivel,

        aciertos: resultado.aciertos,

        fecha:
            insigniaAnterior.fecha ||
            new Date().toISOString()

    };

    return true;

}


/* ========================================
   COMPROBAR REQUISITOS DE LA INSIGNIA
======================================== */

export function obtenerRequisitosInsignia(
    territorio
) {

    const progreso = cargarProgreso();

    const datos = progreso[territorio] || {};

    const examen =
        datos.templo?.completada === true;

    const careos =
        datos.puerta?.completada === true;

    return {

        examen,

        careos,

        todosSuperados: examen && careos

    };

}


/* ========================================
   CONSULTAR INSIGNIA
======================================== */

export function obtenerInsignia(territorio) {

    const progreso = cargarProgreso();

    const datos = progreso[territorio];

    if (!datos) return null;


    /* RECUPERAR INSIGNIAS DE PROGRESOS PREVIOS */

    if (
        !datos.insignia?.conseguida &&
        actualizarInsigniaInterna(
            progreso,
            territorio
        )
    ) {

        guardarProgreso(progreso);

    }

    return datos.insignia || null;

}


/* ========================================
   COMPROBAR SI TIENE LA INSIGNIA
======================================== */

export function insigniaConseguida(territorio) {

    return obtenerInsignia(territorio)
        ?.conseguida === true;

}


/* ========================================
   COMPROBAR SI UN TERRITORIO ESTÁ SUPERADO
======================================== */

export function territorioSuperado(territorio) {

    return insigniaConseguida(territorio);

}


/* ========================================
   COMPROBAR DESBLOQUEO DE TERRITORIOS
======================================== */

export function territorioDesbloqueado(
    territorio,
    territorios = []
) {

    const lista = [...territorios].sort(
        (a, b) => a.orden - b.orden
    );

    const clave =
        typeof territorio === "string"
            ? territorio
            : territorio?.clave;

    const indice = lista.findIndex(
        elemento => elemento.clave === clave
    );


    /* TERRITORIO NO ENCONTRADO */

    if (indice === -1) {

        return false;

    }


    /* PRIMER TERRITORIO SIEMPRE DISPONIBLE */

    if (indice === 0) {

        return true;

    }


    /* COMPROBAR TERRITORIOS ANTERIORES */

    return lista
        .slice(0, indice)
        .every(
            elemento =>
                territorioSuperado(elemento.clave)
        );

}


/* ========================================
   CONSULTAR ESTADO DE UN TERRITORIO
======================================== */

export function obtenerEstadoTerritorio(
    territorio,
    territorios = []
) {

    const clave =
        typeof territorio === "string"
            ? territorio
            : territorio?.clave;

    const desbloqueado =
        territorioDesbloqueado(
            clave,
            territorios
        );

    if (!desbloqueado) {

        return "bloqueado";

    }

    if (territorioSuperado(clave)) {

        return "completado";

    }

    return "disponible";

}


/* ========================================
   OBTENER SIGUIENTE TERRITORIO
======================================== */

export function obtenerSiguienteTerritorio(
    territorio,
    territorios = []
) {

    const lista = [...territorios].sort(
        (a, b) => a.orden - b.orden
    );

    const clave =
        typeof territorio === "string"
            ? territorio
            : territorio?.clave;

    const indice = lista.findIndex(
        elemento => elemento.clave === clave
    );

    if (indice === -1) {

        return null;

    }

    return lista[indice + 1] || null;

}


/* ========================================
   PROGRESO GENERAL DE EGIPTO
======================================== */

export function obtenerProgresoGeneral(
    territorios = []
) {

    const total = territorios.length;

    const completados = territorios.filter(
        territorio =>
            territorioSuperado(territorio.clave)
    ).length;

    const desbloqueados = territorios.filter(
        territorio =>
            territorioDesbloqueado(
                territorio,
                territorios
            )
    ).length;

    const porcentaje = total > 0
        ? Math.round(completados / total * 100)
        : 0;

    return {

        total,

        completados,

        desbloqueados,

        bloqueados: total - desbloqueados,

        porcentaje

    };

}