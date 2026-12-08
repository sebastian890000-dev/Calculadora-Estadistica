# Calculadora Estadística

Calculadora web para **Estadística Computacional**, organizada por unidad y tema. Resuelve los ejercicios paso a paso y muestra las fórmulas en LaTeX.

## Cómo usarla

Abre `web/index.html` con doble clic en cualquier navegador. No necesita instalación ni internet: las fórmulas (KaTeX) y las tipografías están incluidas en `web/vendor/`.

## Temas

**Unidad 1 · Estadística descriptiva**
1. Conceptos y medidas cualitativas: razón, índice, proporción, porcentaje, porcentaje de cambio y de error, tasa.
2. Organización de datos: simple inspección, distribución arbitraria, Sturges y máximo entero; tablas de frecuencias, histograma, bastones y columnas.
3. Medidas de posición: media aritmética, geométrica, armónica y ponderada, mediana, moda, cuartiles, deciles y percentiles (datos clasificados y no clasificados).
4. Medidas de dispersión: rango, varianza, desviación estándar, rango intercuartil, desviación media, coeficiente de variación y diagrama de caja.

**Unidad 4 · Inferencia estadística**
- Estimación e intervalos de confianza (Z, t y proporción).
- Pruebas de hipótesis Z y t para la media, y Z para la proporción.
- Chi-cuadrado de independencia.

## Estructura

```
web/
├── index.html
├── css/estilos.css
├── js/estadistica.js   funciones estadísticas
├── js/app.js           interfaz y temas
└── vendor/             KaTeX y tipografías (ver LICENCIAS.txt)
```
