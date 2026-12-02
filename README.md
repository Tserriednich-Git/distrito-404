# Distrito 404

Juego educativo en español sobre redes, desarrollo de software y ciberseguridad defensiva. La ciudad, los servicios, las cuentas y los registros del juego son ficticios.

## Jugar

Descarga el repositorio con **Code → Download ZIP**, extrae el archivo y abre `index.html` en un navegador moderno. El juego funciona sin instalación, cuenta ni conexión.

- **Campaña**. 60 misiones en 12 distritos, incluidos mapas de red, subneteo, consultas SQL simuladas, pruebas de código y respuesta defensiva.
- **Turno infinito**. Rondas procedurales, corazones, rachas y récords locales.
- **Laboratorio**. Acceso libre a todas las misiones, con guía de campo y glosario.
- **Taller**. 55 objetos en 11 categorías. Usa los créditos que ganas jugando para equipar al personaje y decorar su habitación.
- **Tablón**. Consejos rotativos de redes, desarrollo, datos, operaciones, ciberseguridad e IA.

El progreso, el turno y el taller se guardan en el navegador. Puedes exportar e importar el progreso de campaña desde **Progreso**. Si cambias el navegador o la ubicación del HTML, conviene exportar primero el progreso que quieras conservar. Revisa [LEEME.txt](LEEME.txt) para más detalles.

## Pruebas

Desde la raíz del repositorio, ejecuta estos comandos con Node.js 24:

```sh
node tests/juego.cjs
node tests/graficos.cjs
```

Las pruebas simulan eventos de la interfaz y comprueban las 60 misiones, el generador infinito, el guardado, la tienda y las diferencias gráficas entre configuraciones del taller. `index.html` reúne el código, los estilos, los datos y las ilustraciones del juego.
