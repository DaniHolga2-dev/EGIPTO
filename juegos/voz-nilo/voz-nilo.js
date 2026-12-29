import { crearOido } from "../../comun/oido.js";

export function montar(contenedor, opciones) {

    const datos = opciones.juego;
    const textos = datos.textos;
    const rondas = opciones.rondas;
    const config = datos.configuracion;

    const oido = crearOido();
    const control = new AbortController();

    let rondaActual = 0;
    let puntos = 0;
    let intentos = 0;
    let distancia = 0;
    let animacion = null;
    let cerrado = false;
    let jugando = false;
    let ocupado = false;
    let terminado = false;

    const inicioJuego = performance.now();

    const juego = document.createElement("section");
    juego.className = "eg-voz-nilo";

    contenedor.appendChild(juego);

    function escuchar(elemento, evento, funcion) {
        elemento.addEventListener(evento, funcion, {
            signal: control.signal
        });
    }

    function mostrarRonda() {

        const ronda = rondas[rondaActual];

        distancia = 0;

        juego.innerHTML = `
            <div class="eg-voz-cabecera">
                <h3>${datos.titulo}</h3>
                <span>
                    ${textos.ronda} ${rondaActual + 1}
                    / ${rondas.length}
                </span>
                <span>${textos.puntos}: ${puntos}</span>
            </div>

            <div class="eg-voz-paisaje">
                <div class="eg-voz-sol"></div>
                <div class="eg-voz-piramide"></div>
                <div class="eg-voz-piramide eg-voz-piramide-dos"></div>
                <div class="eg-voz-rio">
                    <div class="eg-voz-barca">⛵</div>
                    <div class="eg-voz-meta">🏁</div>
                </div>
            </div>

            <div class="eg-voz-frase">
                ${ronda.mensaje}
            </div>

            <div class="eg-voz-medidor">
                <div class="eg-voz-zona-baja"></div>
                <div class="eg-voz-zona-correcta"></div>
                <div class="eg-voz-zona-alta"></div>
                <div class="eg-voz-indicador"></div>
            </div>

            <div class="eg-voz-etiquetas">
                <span>${textos.bajo}</span>
                <span>${textos.correcto}</span>
                <span>${textos.alto}</span>
            </div>

            <div class="eg-voz-estadisticas">
                <span class="eg-voz-tiempo">
                    ${textos.tiempo}: ${ronda.limite}s
                </span>
                <span class="eg-voz-distancia">
                    ${textos.distancia}: 0%
                </span>
            </div>

            <p class="eg-voz-mensaje" aria-live="polite">
                ${datos.descripcion}
            </p>

            <div class="eg-voz-botones">
                <button class="eg-voz-iniciar">
                    ${textos.iniciar}
                </button>

                <button class="eg-voz-omitir">
                    ${textos.sinMicro}
                </button>

                <button class="eg-voz-continuar" hidden>
                    ${textos.continuar}
                </button>
            </div>
        `;

        escuchar(
            juego.querySelector(".eg-voz-iniciar"),
            "click",
            iniciarRonda
        );

        escuchar(
            juego.querySelector(".eg-voz-omitir"),
            "click",
            () => finalizarJuego(true)
        );

        escuchar(
            juego.querySelector(".eg-voz-continuar"),
            "click",
            siguienteRonda
        );
    }

    async function iniciarRonda() {

        if (cerrado || jugando || ocupado || terminado) {
            return;
        }

        ocupado = true;

        const boton = juego.querySelector(".eg-voz-iniciar");
        const mensaje = juego.querySelector(".eg-voz-mensaje");

        boton.disabled = true;

        const activado = await oido.iniciar();

        if (cerrado || terminado) {
            await oido.detener();
            return;
        }

        if (!activado) {
            mensaje.textContent = textos.errorMicro;
            boton.disabled = false;
            ocupado = false;
            return;
        }

        mensaje.textContent = textos.calibrando;

        const calibrado = await oido.calibrar(
            config.calibracionMs
        );

        if (cerrado || terminado) {
            await oido.detener();
            return;
        }

        if (!calibrado) {
            mensaje.textContent = textos.errorMicro;
            boton.disabled = false;
            ocupado = false;
            return;
        }

        intentos++;
        ocupado = false;
        jugando = true;
        distancia = 0;

        mensaje.textContent = textos.preparado;

        const ronda = rondas[rondaActual];

        const inicio = performance.now();

        let anterior = inicio;

        function actualizar(ahora) {

            if (cerrado || terminado || !jugando) {
                return;
            }

            if (!oido.estaActivo()) {

                jugando = false;
                ocupado = false;

                mensaje.textContent = textos.errorMicro;
                boton.disabled = false;

                return;
            }

            const delta = Math.min(
                (ahora - anterior) / 1000,
                0.1
            );

            anterior = ahora;

            const transcurrido = (ahora - inicio) / 1000;

            const nivel = oido.intensidad();

            const indicador = juego.querySelector(
                ".eg-voz-indicador"
            );

            indicador.style.left = `${nivel}%`;

            if (nivel < config.intensidadMinima) {

                mensaje.textContent = textos.bajo;

            } else if (nivel > config.intensidadMaxima) {

                mensaje.textContent = textos.alto;

            } else {

                mensaje.textContent = textos.correcto;

                distancia += delta / ronda.duracion * 100;
            }

            distancia = Math.min(100, distancia);

            juego.querySelector(
                ".eg-voz-barca"
            ).style.left = `${distancia * 0.8}%`;

            juego.querySelector(
                ".eg-voz-distancia"
            ).textContent =
                `${textos.distancia}: ${Math.floor(distancia)}%`;

            juego.querySelector(
                ".eg-voz-tiempo"
            ).textContent =
                `${textos.tiempo}: ${
                    Math.max(
                        0,
                        Math.ceil(ronda.limite - transcurrido)
                    )
                }s`;

            if (distancia >= 100) {

                terminarRonda(true);
                return;
            }

            if (transcurrido >= ronda.limite) {

                terminarRonda(false);
                return;
            }

            animacion = requestAnimationFrame(actualizar);
        }

        animacion = requestAnimationFrame(actualizar);
    }

    function terminarRonda(acierto) {

        jugando = false;

        cancelAnimationFrame(animacion);

        oido.detener();

        const mensaje = juego.querySelector(
            ".eg-voz-mensaje"
        );

        const iniciar = juego.querySelector(
            ".eg-voz-iniciar"
        );

        const continuar = juego.querySelector(
            ".eg-voz-continuar"
        );

        if (acierto) {

            if (intentos === 1) {
                puntos++;
            }

            mensaje.textContent = textos.acierto;

            mensaje.classList.add("eg-voz-exito");

            iniciar.hidden = true;
            continuar.hidden = false;

            juego.querySelector(
                ".eg-voz-omitir"
            ).hidden = true;

            continuar.focus({ preventScroll: true });

        } else {

            mensaje.textContent = textos.error;

            iniciar.disabled = false;
        }
    }

    function siguienteRonda() {

        rondaActual++;
        intentos = 0;

        if (rondaActual >= rondas.length) {

            finalizarJuego(false);

        } else {

            mostrarRonda();
        }
    }

    function finalizarJuego(sinMicro) {

        if (terminado || cerrado) return;

        terminado = true;
        jugando = false;

        cancelAnimationFrame(animacion);

        oido.detener();

        const nota = sinMicro
            ? null
            : Math.round(puntos / rondas.length * 100) / 10;

        juego.innerHTML = `
            <div class="eg-voz-final">
                <div class="eg-voz-trofeo">
                    ${datos.iconoFinal}
                </div>

                <h3>${textos.final}</h3>

                <p>
                    ${sinMicro
                        ? textos.sinMicro
                        : `${textos.resultado}: ${puntos}
                           / ${rondas.length}`
                    }
                </p>
            </div>
        `;

        opciones.alAcabar?.({

            aciertos: sinMicro ? 0 : puntos,

            total: rondas.length,

            nota,

            sinMicro,

            segundos: Math.round(
                (performance.now() - inicioJuego) / 1000
            )

        });
    }

    function cerrar() {

        cerrado = true;
        jugando = false;

        cancelAnimationFrame(animacion);

        control.abort();

        oido.detener();

        juego.remove();
    }

    mostrarRonda();

    return { cerrar };
}