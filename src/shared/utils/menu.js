// Orden de los módulos según la ficha del proyecto:
// Configuración → Compras → Producción → Ventas.
// En el menú lateral cada sección es un desplegable (solo uno abierto a la vez); las que tienen `directo` van como enlace suelto.
export const menu = [
  {
    seccion: 'PRINCIPAL',
    directo: true, // sin desplegable: el Dashboard va suelto, arriba del todo
    items: [
      { label: 'Dashboard', active: true }
    ]
  },

  {
    seccion: 'CONFIGURACIÓN',
    items: [
      { label: 'Roles', path: '/roles' },
      { label: 'Usuarios', path: '/usuarios' }
    ]
  },

  {
    seccion: 'COMPRAS',
    items: [
      { label: 'Insumos', path: '/insumos' },
      { label: 'Minas y acopios', path: '/minas' },
      { label: 'Leyes', path: '/leyes' },
      { label: 'Proveedores', path: '/proveedores' },
      { label: 'Compras', path: '/compras' }
    ]
  },

  {
    seccion: 'PRODUCCIÓN',
    items: [
      { label: 'Empleados', path: '/empleados' },
      { label: 'Producción', path: '/produccion' }
    ]
  },

  {
    seccion: 'VENTAS',
    items: [
      { label: 'Clientes', path: '/clientes' },
      { label: 'Pedidos', path: '/pedidos' },
      { label: 'Abonos', path: '/abonos' },
      { label: 'Ventas', path: '/ventas' }
    ]
  }
];
