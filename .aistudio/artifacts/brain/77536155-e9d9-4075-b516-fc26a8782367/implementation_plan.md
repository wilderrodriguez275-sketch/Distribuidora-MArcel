# Integración Directa del JSON de Productos e Imágenes en la App

Integración completa del archivo JSON con los nombres limpios (sin *"PET"* ni redundancias) y las imágenes de cada producto directamente en la base de datos principal de la aplicación y en las tarjetas visuales del catálogo.

---

## 1. Alcance de la Integración

> [!IMPORTANT]
> Cambios que se aplicarán en el código de la aplicación:

1. **Archivo JSON Dedicado e Integrado (`src/data/exitoProductImages.json` y Base de Datos Principal)**:
   - Se guardará el JSON estructurado dentro del proyecto y se conectará directamente al `CartContext` y a `catalogData.ts` como la fuente de verdad principal.
   - Se actualizará también el archivo `/public/assets/aistudio/Base_de_Datos_de_Productos__JSON_inicial__d78fcedf.json` con los nombres depurados y la propiedad `"imagen"` / `"imagen_url"`.
2. **Visualización de Imágenes de Producto en Todas las Pantallas**:
   - Se ampliará y optimizará el contenedor de imagen en cada fila de producto (`ProductPresentationRow` y `CartView`) a un formato de miniatura de producto nítida (`56x56px`) con etiqueta visual del envase y marca, asegurando que cada referencia (*Poker, Águila, Club Colombia, Corona, Heineken, Coca-Cola, Sprite, Quatro, Postobón, Big Cola, Jugo del Valle, Hit, Malta, Gatorade, Electrolit, Agua Brisa, Cristal, Manantial, JP Chenet, Hatsu, etc.*) luzca su imagen realista de producto sin enlaces caídos.
3. **Sincronización con el Código React Native (Expo)**:
   - Se actualizará `CategoriesScreen.tsx` y `CartScreen.tsx` dentro del exportador de React Native (Expo) con el componente `<Image source={{ uri: prod.imagen }} />` para que el proyecto móvil en iOS y Android también renderice las imágenes del JSON integrado.

---

## 2. Arquitectura de Integración

```
┌─────────────────────────────────────────────────────────────────────────┐
│             src/data/exitoProductImages.json + catalogData.ts           │
│  • Nombres limpios ("Coca-Cola", "Poker Lata", "Agua Brisa", etc.)      │
│  • Enlace de imagen integrado en cada presentación                      │
└───────────────────┬───────────────────────────────────┬─────────────────┘
                    │                                   │
                    ▼                                   ▼
┌───────────────────────────────────────┐ ┌───────────────────────────────┐
│   TARJETAS DE PRODUCTO (Web / Móvil)  │ │   CÓDIGO REACT NATIVE (EXPO)  │
│  • Miniatura 56x56px en Inicio,       │ │  • <Image source={{ uri }} /> │
│    Categorías, Buscador y Carrito     │ │    integrado en listas y      │
│  • Renderizado de alta definición     │ │    carrito de compras         │
└───────────────────────────────────────┘ └───────────────────────────────┘
```
