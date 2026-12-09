# Calculadora Estadística

Calculadora web para **Estadística Computacional**, organizada por unidad y tema. Resuelve los ejercicios paso a paso y muestra las fórmulas en LaTeX.

## Cómo usarla

Abre `web/index.html` con doble clic en cualquier navegador. No necesita instalación ni internet: las fórmulas (KaTeX), las tipografías y el lector de Excel están incluidos en `web/vendor/`.
**Cargar datos desde archivos:** los botones «Cargar Excel o CSV» aceptan `.xlsx`, `.xls`, `.ods` y `.csv` (con coma, punto y coma o tabulación, y coma decimal). Están en «Tus datos», en la tabla de datos clasificados, en la media ponderada, en chi-cuadrado y en sesgo/ECM.

## Temas

**Unidad 1 · Estadística descriptiva**
1. Conceptos y medidas cualitativas: razón, índice, proporción, porcentaje, porcentaje de cambio y de error, tasa, cuentas al revés (total, parte, a y b desde el índice o la razón) y muestreo estratificado y por conglomerados.
2. Organización de datos: simple inspección, distribución arbitraria, Sturges y máximo entero; tablas de frecuencias, histograma, bastones y columnas.
3. Medidas de posición: media aritmética, geométrica, armónica y ponderada, mediana, moda, cuartiles, deciles y percentiles (datos clasificados y no clasificados), y cuántos datos hay en un rango (con interpolación en tablas).
4. Medidas de dispersión: rango, varianza, desviación estándar, rango intercuartil, desviación media, coeficiente de variación y diagrama de caja, también para datos clasificados.

**Unidad 4 · Inferencia estadística**
- Estimación e intervalos de confianza (Z, t y proporción con p̂ y q̂), comparación 90/95/99 %, tamaño de muestra mínimo, efecto de n en el error estándar, y sesgo, eficiencia y ECM de estimadores.
- Pruebas de hipótesis Z y t para la media, y Z para la proporción.
- Chi-cuadrado de independencia.

**Repaso:** formulario con todas las fórmulas por tema.

**Además:** cada tabla muestra cómo se calcula cada celda; botón para imprimir o guardar en PDF el tema actual; modo oscuro; lo que escribes se guarda en el navegador; animaciones suaves (se desactivan si el sistema pide reducir movimiento).

## Estructura

```
web/
├── index.html
├── css/estilos.css
├── js/estadistica.js   funciones estadísticas
├── js/app.js           interfaz y temas
└── vendor/             KaTeX, tipografías y SheetJS (ver LICENCIAS.txt)
```
