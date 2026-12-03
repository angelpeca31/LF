# Sistema de diseño inicial

Referencias prioritarias: Salud, Alimentación y Sueño en `referencias/`. Son guías, no fondos. La primera fase visual ya incluye paneles funcionales, avatar por capas, iconos e ilustraciones SVG originales y gráficos. Consultar `fase-visual.md` para el alcance y los límites.

| Token | Valor |
|---|---|
| Fondo | #F7F8FC |
| Tarjeta | #FFFFFF |
| Texto | #172033 |
| Texto secundario | #748096 |
| Morado | #8B5CF6 |
| Morado secundario | #A78BFA |
| Lavanda | #F0E9FF |
| Verde | #E3F5E8 |
| Azul | #E8F0FC |
| Rosa | #FCE8EE |
| Naranja | #FFF0E3 |
| Bordes | #E9EAF2 |

Inter se incluye localmente con @fontsource/inter, pesos 400/500/600 y licencia SIL OFL en el paquete. No se consulta un servicio remoto al visualizar la aplicación. Títulos claros y detalles secundarios discretos. Se aumentó la legibilidad de textos pequeños; queda pendiente una auditoría integral de contraste y accesibilidad.

Tarjetas blancas, bordes suaves de 20–22px y sombras pastel sutiles. Espaciado base 4px. Menú lateral en escritorio y fila desplazable en móvil. Foco visible, enlaces semánticos, salto al contenido y títulos de página. Navegación con iconos SVG; logotipo SVG básico. El perfil conserva una inicial y ofrece acceso exclusivo al editor del avatar.

Fase posterior: componentes SVG personalizados, avatar 2D, estados vacíos/error/carga, progreso con valores y referencias válidos, gráficos accesibles y pruebas visuales a varios tamaños.
