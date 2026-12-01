# Prontuario de roles y atención comercial CIRCULA

Versión: borrador funcional para unificar web, app, Telegram y WhatsApp.

## 1. Dos tipos de acceso

CIRCULA debe conservar dos accesos separados:

- **Personal interno:** manager general, admin principal y agente/broker. Usa una cuenta de equipo y el panel interno.
- **Cliente/usuario:** entra con su código CIRCULA y contraseña. Su acceso y sus funciones de negocio dependen de su perfil y plan.

El rol de personal nunca se asigna desde el formulario público. El plan de un cliente nunca concede permisos de personal. La API es la autoridad; ocultar botones en web o app no sustituye validar permisos en el servidor.

## 2. Matriz de permisos propuesta

| Área | Manager general | Admin principal | Agente / broker | Cliente |
|---|---|---|---|---|
| Configuración y contenido del sitio | Crear, editar, publicar y retirar todo | Cambios operativos aprobados; sin cambiar la configuración global | Sin acceso | Sin acceso |
| Cuentas del equipo y roles | Crear, modificar, activar y desactivar | Sin administrar roles | Sin acceso | Sin acceso |
| Usuarios y solicitudes de alta | Ver, aprobar, rechazar y corregir | Aprobar/rechazar cuentas y solicitudes asignadas | Solo datos mínimos de sus casos asignados | Ver y editar su propia cuenta, según estado |
| Productos, servicios, restaurantes e inmuebles | Control total y moderación | Subir, editar, aprobar, pausar y retirar según permisos | Ver publicaciones relacionadas con sus casos | Publicar y administrar lo propio según plan y aprobación |
| Conversaciones y negociaciones | Ver y reasignar todas | Supervisar y reasignar todas | Atender y actualizar únicamente casos asignados | Consultar y responder sus propios casos |
| PQRS | Ver, asignar, resolver y revisar todas | Recibir, clasificar, responder y cerrar PQRS | Solo si una PQRS se convierte en su caso comercial y se autoriza | Radicar y seguir sus propias PQRS |
| Tráfico e informes | Todos los indicadores | Tráfico operativo y reportes definidos | Su carga y sus tiempos | Sus métricas personales si se habilitan |
| Pagos, planes y datos sensibles | Administrar reglas; cambios quedan auditados | Consultar lo necesario para aprobar operaciones; no ver secretos de pago | No ve pagos ni documentos privados | Consultar su plan y pagos propios |
| Auditoría | Consultar y exportar; no borrar registros | Consultar las acciones necesarias para su función | Ver solo el historial de su caso | Ver el historial que corresponde a su cuenta |

**Manager general:** acceso total de operación y configuración del sitio. Cada acción crítica, incluida una acción del manager, conserva registro de auditoría. La integridad de los registros de auditoría y el control de secretos no deben poder desactivarse desde una pantalla común.

**Admin principal:** administra el trabajo diario: revisión de altas, publicaciones y archivos autorizados, PQRS, asignación de casos y control del tráfico. No crea otros administradores ni cambia credenciales, permisos globales o configuración de secretos.

**Agente / broker:** recibe casos comerciales asignados. Puede dar bienvenida, hacer preguntas necesarias, contactar al vendedor a través del sistema, transmitir ofertas y contraofertas y registrar el resultado. No ve conversaciones ajenas, documentos de identidad ni datos de contacto privados de las partes. CIRCULA media la conversación y no comparte teléfonos o correos entre comprador y vendedor.

**Cliente:** conserva su código CIRCULA, perfil, plan, publicaciones, conversaciones y PQRS propios. Los límites del plan se validan en servidor. Los planes actuales del bot son Gratis, Inicial, Medio y Premium; sus beneficios y comisiones se deben leer de la misma configuración compartida, nunca de valores enviados por el navegador.

## 3. Nombres de roles que ya existen y compatibilidad

En el panel Flask revisado, los roles internos guardados son `manager`, `administrador` y `broker`. El manager es quien administra el equipo; el broker solo recibe solicitudes asignadas y no puede cambiar una solicitud ajena. El administrador y el manager pueden asignar solicitudes. El panel tiene los estados `Activa`, `Asignada`, `En espera` y `Cerrada`.

La correspondencia de nombres propuesta es:

- `manager` → **Manager general**.
- `administrador` → **Admin principal**.
- `broker` → **Agente / broker**.
- Cuenta de cliente → identidad independiente, código CIRCULA y plan; no es un rol de personal.

No se deben renombrar los valores existentes de la base de datos hasta hacer una migración revisada. El panel actual ya tiene control básico para solicitudes, asignación y estado; aún no es la bandeja de chat en vivo compartida por app y web.

## 4. Cómo debe funcionar la intermediación

1. Un cliente pregunta por un producto, servicio o restaurante desde la web o la app. El servidor crea o recupera una conversación canónica ligada al cliente y, si aplica, al anuncio.
2. La IA puede orientar al cliente. Si pide atención humana, inicia una negociación, trata un asunto sensible o necesita una gestión que la IA no puede resolver, crea un caso en la bandeja.
3. El servidor busca brokers activos y disponibles, primero por categoría/ciudad y luego por menor carga; desempata de forma rotativa. La asignación se hace en servidor para impedir que dos brokers reclamen el mismo caso.
4. La web y la app del broker reciben el mismo aviso. Si no hay nadie disponible, el caso queda en cola y el asistente informa que el equipo responderá después.
5. El broker atiende desde la conversación: pregunta lo indispensable, consulta al vendedor desde CIRCULA y lleva las respuestas a quien busca. Las ofertas, contraofertas, aceptación/rechazo y acuerdos se registran; el broker no decide por las partes.
6. Se cierra como resuelto, no concretado, cancelado o escalado. La persona usuaria conserva el seguimiento en su propia cuenta y canal.

La conversación debe usar el mismo `conversation_id` en web y app. Si el origen es Telegram o WhatsApp, el servidor y los adaptadores existentes entregan los mensajes al canal de origen, respetando las reglas y ventanas de cada plataforma. Nunca se muestra un teléfono privado en la bandeja.

## 5. Contrato de API compartida que requiere web y app

Las rutas siguientes son la propuesta para implementar. **No forman parte todavía de la API disponible de la web/app.** No deben conectarse hasta que el backend las implemente con autorización del lado servidor.

- `POST /staff/session` → autentica personal interno con una sesión segura separada de clientes.
- `GET /staff/me` → rol, nombre y permisos efectivos del empleado.
- `DELETE /staff/session` → cierre de sesión.
- `PATCH /staff/presence` → disponible/ocupado, canal activo (web/app) y latido de conexión.
- `GET /staff/inbox?status=&category=&city=&channel=` → bandeja autorizada para el rol.
- `POST /staff/conversations/{id}/claim` → broker disponible reclama un caso libre, con bloqueo atómico.
- `POST /staff/conversations/{id}/assign` → reasignación exclusiva de manager/admin.
- `GET /staff/conversations/{id}/messages` y `POST /staff/conversations/{id}/messages` → historial y respuesta canalizada al cliente.
- `PATCH /staff/conversations/{id}` → estado, categoría y resultado de negociación, con validación de rol.
- `GET /staff/events` → SSE/WebSocket con casos nuevos, mensajes, asignaciones y cambios; si no está disponible, la app/web consulta periódicamente.
- `GET /staff/pqrs`, `PATCH /staff/pqrs/{id}` → cola y resolución administrativa de PQRS.
- `GET /staff/metrics` → métricas agregadas permitidas a manager/admin.

Cada respuesta incluye permisos efectivos; los datos de clientes se limitan al mínimo necesario. Los adjuntos privados se entregan con enlaces temporales autorizados y nunca se publican en la carpeta web. Acciones de asignación, lectura sensible, respuesta y cambio de estado se auditan.

## 6. Parámetros necesarios en la app móvil

La app Flutter usa `CIRCULA_API_BASE_URL`, autenticación de cliente, almacenamiento seguro, catálogo de tiendas y sesión/chat del bot. La API del bot entrega las mismas rutas de conversación por `/sesion`, `/mensaje` y `/mensajes`; restaurantes se sirve bajo `/restaurantes`. La copia móvil revisada todavía llama algunas rutas de restaurante en inglés (`/restaurants`), así que esa parte debe alinearse con `CIRCULA_API_V1.yaml`. No aparece login interno ni bandeja de broker.

La app debe añadir una entrada **Acceso de equipo** separada del inicio de clientes. Tras login interno, `/staff/me` determina qué ve la persona:

- Manager general: panel y configuración permitidos.
- Admin principal: revisión, PQRS, publicaciones, asignaciones e informes operativos autorizados.
- Broker: disponibilidad y bandeja de casos propios.

El módulo móvil y el panel web no mantienen copias distintas de los mensajes: ambos leen/escriben en la API compartida. El token interno se guarda en almacenamiento seguro del dispositivo, separado del token de cliente. Las alertas push solo avisan que hay actividad; el contenido se vuelve a cargar con permisos del servidor.

## 7. Lo confirmado y lo pendiente

**Confirmado por los archivos revisados:** el panel Flask tiene login de personal, tres roles técnicos (`manager`, `administrador`, `broker`), asignación de solicitudes, restricción de brokers a sus casos y creación de personal exclusiva del manager. El bot incluye un guion de negociación que prohíbe compartir datos de contacto y permite escalar asuntos sensibles. La app móvil actual autentica clientes y ofrece restaurante/asistente; no incluye una bandeja de broker.

**Confirmado en la API actual:** el bot comparte chat, botones, sesión asociable a cuenta, catálogo/menú de restaurantes, catálogo/fotos de tiendas y rutas de cuenta para web/app. **Pendiente:** alinear las rutas de restaurantes en Flutter; API común de personal, presencia e inbox de broker; login de equipo móvil; PQRS y métricas; publicaciones generales/VIP; permisos detallados de archivos y auditoría extendida. La web y Flutter deben apuntar al mismo backend HTTPS.

## 8. Reglas de seguridad y operación

- Autorización de cada ruta en servidor; las restricciones del cliente son solo de presentación.
- Autenticación de empleados separada de los clientes, contraseñas con hash, sesiones seguras, cierre y revocación de accesos.
- MFA recomendado para manager/admin; CSRF en formularios web y límites de intentos.
- No mostrar ni registrar contraseñas, tokens, números de pago o archivos de identidad en logs.
- No incluir documentos KYC en bandejas de broker. Separar archivos privados de imágenes públicas de anuncios.
- No exponer teléfonos/correos entre las partes; mantener la comunicación mediada y registrar consentimientos.
- Auditoría inmutable para aprobación de usuarios, PQRS, asignaciones, publicaciones y cambios de privilegios.
- No se publican automáticamente anuncios en grupos/redes desde esta interfaz; cada canal requiere permisos, consentimiento y una integración de publicación aparte.

## Paquete de integración vigente

Para pasar el trabajo a las herramientas que mantienen la app y el bot, usar la especificación [CIRCULA_API_V1.yaml](CIRCULA_API_V1.yaml), la guía [GUIA_INTEGRACION_WEB_APP_BOT.md](GUIA_INTEGRACION_WEB_APP_BOT.md) y los prompts [PROMPT_PARA_HERRAMIENTA_APP.md](PROMPT_PARA_HERRAMIENTA_APP.md) y [PROMPT_PARA_HERRAMIENTA_BOT.md](PROMPT_PARA_HERRAMIENTA_BOT.md). La especificación es un contrato de integración; no significa que todas las rutas ya estén implementadas o desplegadas.

