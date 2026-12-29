/* ========================================
   EGIPTO - SISTEMA DE AUDIO Y MICRÓFONO
======================================== */

export function crearOido() {

    let contexto = null;
    let flujo = null;
    let fuente = null;
    let analizador = null;
    let muestras = null;

    let ruidoBase = 0;
    let activo = false;
    let generacion = 0;


    /* ACTIVAR MICRÓFONO */

    async function iniciar() {

        await detener();

        const turno = ++generacion;

        try {

            if (!navigator.mediaDevices?.getUserMedia) {

                throw new Error(
                    "Micrófono no disponible"
                );

            }

            const nuevoFlujo =
                await navigator.mediaDevices.getUserMedia({

                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: false
                    },

                    video: false

                });

            if (turno !== generacion) {

                nuevoFlujo.getTracks().forEach(
                    pista => pista.stop()
                );

                return false;

            }

            flujo = nuevoFlujo;

            const AudioContext =
                window.AudioContext ||
                window.webkitAudioContext;

            contexto = new AudioContext();

            await contexto.resume();

            if (turno !== generacion) {

                return false;

            }

            fuente = contexto.createMediaStreamSource(
                flujo
            );

            analizador = contexto.createAnalyser();

            analizador.fftSize = 2048;

            muestras = new Float32Array(
                analizador.fftSize
            );

            fuente.connect(analizador);

            activo = true;

            document.addEventListener(
                "visibilitychange",
                comprobarVisibilidad
            );

            return true;

        } catch (error) {

            if (turno === generacion) {

                await detener();

            }

            console.error(
                "Error de micrófono:",
                error
            );

            return false;

        }

    }


    /* MEDIR VOLUMEN REAL */

    function medirVolumen() {

        if (!activo || !analizador) {

            return 0;

        }

        analizador.getFloatTimeDomainData(
            muestras
        );

        let suma = 0;

        for (const muestra of muestras) {

            suma += muestra * muestra;

        }

        return Math.sqrt(
            suma / muestras.length
        );

    }


    /* CALIBRAR RUIDO AMBIENTAL */

    async function calibrar(duracion = 1000) {

        if (!activo) return false;

        const turno = generacion;

        const inicio = performance.now();

        let suma = 0;
        let mediciones = 0;

        while (
            activo &&
            turno === generacion &&
            performance.now() - inicio < duracion
        ) {

            suma += medirVolumen();

            mediciones++;

            await new Promise(resolve => {

                setTimeout(resolve, 50);

            });

        }

        if (!activo || turno !== generacion) {

            return false;

        }

        ruidoBase = mediciones
            ? suma / mediciones
            : 0;

        return true;

    }


    /* INTENSIDAD ENTRE 0 Y 100 */

    function intensidad() {

        if (!activo) return 0;

        const volumen = medirVolumen();

        const volumenLimpio = Math.max(
            0,
            volumen - ruidoBase
        );

        const nivel = volumenLimpio * 500;

        return Math.min(
            100,
            Math.max(0, Math.round(nivel))
        );

    }


    /* DETENER AL OCULTAR LA PÁGINA */

    function comprobarVisibilidad() {

        if (document.hidden) {

            detener();

        }

    }


    /* LIBERAR MICRÓFONO */

    async function detener() {

        generacion++;

        activo = false;

        document.removeEventListener(
            "visibilitychange",
            comprobarVisibilidad
        );

        if (fuente) {

            fuente.disconnect();

        }

        if (analizador) {

            analizador.disconnect();

        }

        if (flujo) {

            flujo.getTracks().forEach(pista => {

                pista.stop();

            });

        }

        const contextoAnterior = contexto;

        contexto = null;
        flujo = null;
        fuente = null;
        analizador = null;
        muestras = null;

        ruidoBase = 0;

        if (
            contextoAnterior &&
            contextoAnterior.state !== "closed"
        ) {

            await contextoAnterior.close();

        }

    }


    /* FUNCIONES DISPONIBLES */

    return {

        iniciar,

        calibrar,

        intensidad,

        detener,

        estaActivo() {

            return activo;

        }

    };

}