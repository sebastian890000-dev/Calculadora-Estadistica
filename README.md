# Calculadora Estadística

Calculadora web para **Estadística Computacional**, organizada por unidad y tema. Resuelve los ejercicios paso a paso y muestra las fórmulas en LaTeX.

## Cómo usarla

Abre `web/index.html` con doble clic en cualquier navegador. No necesita instalación ni internet: las fórmulas (KaTeX), las tipografías y el lector de Excel están incluidos en `web/vendor/`.
**Cargar datos desde archivos:** los botones «Cargar Excel o CSV» aceptan `.xlsx`, `.xls`, `.ods` y `.csv` (con coma, punto y coma o tabulación, y coma decimal). Están en «Tus datos», en la tabla de datos clasificados, en la media ponderada, en chi-cuadrado y en sesgo/ECM.

## Temas

**Unidad 1 · Estadística descriptiva**
1. Conceptos y medidas cualitativas: razón, índice, proporción, porcentaje, porcentaje de cambio y de error, tasa.
2. Organización de datos: simple inspección, distribución arbitraria, Sturges y máximo entero; tablas de frecuencias, histograma, bastones y columnas.
3. Medidas de posición: media aritmética, geométrica, armónica y ponderada, mediana, moda, cuartiles, deciles y percentiles (datos clasificados y no clasificados).
4. Medidas de dispersión: rango, varianza, desviación estándar, rango intercuartil, desviación media, coeficiente de variación y diagrama de caja.

**Unidad 4 · Inferencia estadística**
- Estimación e intervalos de confianza (Z, t y proporción con p̂ y q̂), comparación 90/95/99 %, tamaño de muestra mínimo, efecto de n en el error estándar, y sesgo, eficiencia y ECM de estimadores.
- Pruebas de hipótesis Z y t para la media, y Z para la proporción.
- Chi-cuadrado de independencia.

## Estructura

```
web/
├── index.html
├── css/estilos.css
├── js/estadistica.js   funciones estadísticas
├── js/app.js           interfaz y temas
└── vendor/             KaTeX, tipografías y SheetJS (ver LICENCIAS.txt)
```
