# El Huevo Dorado

Tercera y última entrega de la saga de Chispa (después de *Puelche* y *El Huevo Violeta*).
Aventura vista desde arriba por la Mendoza del 2189, con los recuerdos de Don Tito en 2144.

**Acto 1 (etapa 1):** prólogo en historieta, el barrio de Don Tito, la plaza Independencia, la peatonal,
los portones y el lago del Parque; la mazmorra del Rosedal helado (guantes, espinas, bloque, llave y la Mantis de las Rosas);
el desmutador al revés y las acequias en tamaño chiquito (Bichi de caballo, el gancho, la compuerta y la Ninfa del Canal);
el recuerdo 1 (avioneta, 2144) y el recuerdo 2 (sigilo con Teresa en el Valle de Uco). Vecinos con misiones y corazones extra.

- Motor: Phaser 3 (`lib/phaser.min.js`), sin compilar nada.
- Salas, diálogos e historietas: `js/data.js`. Zonas para caminar y recortes: `js/geo.js` (lo genera `geo.py`). Juego: `js/game.js`. Música y sonidos sintetizados: `js/audio.js`.
- Imágenes: Gemini (fondo verde), recortadas a tiras webp en `a/`.
- Se instala en el cel (PWA) y funciona sin conexión.

Controles: en el cel, deslizar a la izquierda para caminar, ACCIÓN y BICHI a la derecha.
En la compu: flechas o WASD, espacio (acción), C (Bichi), Esc (pausa).
