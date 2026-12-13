import 'dart:typed_data';

import 'package:flutter/material.dart';

import 'panel_negocio.dart';

/// Encabezado de «Mi sesión»: el título con el logo de CIRCULA al lado (igual que en la web).
class MiSesionHeader extends StatelessWidget {
  const MiSesionHeader({super.key});

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Flexible(
              child: Text(
                'MI SESIÓN CIRCULA',
                style: TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.4,
                  color: Color(0xff173e3d),
                ),
              ),
            ),
            const SizedBox(width: 12),
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Image.asset(
                'assets/branding/circula_logo.jpg',
                width: 46,
                height: 46,
                fit: BoxFit.cover,
                semanticLabel: 'Logo de CIRCULA',
              ),
            ),
          ],
        ),
      );
}

/// «Mis servicios»: lo que el cliente usa con CIRCULA, lo que le falta y los beneficios de su plan.
/// Cada servicio lleva un botón que abre el asistente con un mensaje listo para gestionarlo.
class MisServiciosCard extends StatefulWidget {
  const MisServiciosCard({super.key, required this.get, required this.onAssistant, this.post, this.bytes});

  final Future<dynamic> Function(String path) get;
  final Future<dynamic> Function(String path, Map<String, dynamic> body)? post;
  final Future<Uint8List> Function(String path)? bytes;
  final void Function(String mensaje) onAssistant;

  @override
  State<MisServiciosCard> createState() => _MisServiciosCardState();
}

class _MisServiciosCardState extends State<MisServiciosCard> {
  List<Map<String, dynamic>> _items = const [];
  bool _cargando = true;
  String _error = '';

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  Future<void> _cargar() async {
    try {
      final r = Map<String, dynamic>.from(await widget.get('/app/servicios') as Map);
      final lista = (r['items'] as List?) ?? const [];
      if (!mounted) return;
      setState(() {
        _items = [for (final i in lista) Map<String, dynamic>.from(i as Map)];
        _cargando = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'No pudimos cargar tus servicios. Inténtalo de nuevo.';
        _cargando = false;
      });
    }
  }

  /// Menú de 3 puntos de una publicación o servicio: revisar, modificar, pedir ayuda (van al asistente) y eliminar.
  Widget _menu3(BuildContext context, Map<String, dynamic> tarjeta, Map<String, dynamic> it) {
    final msg = Map<String, dynamic>.from((it['mensajes'] as Map?) ?? const {});
    return PopupMenuButton<String>(
      tooltip: 'Opciones',
      icon: const Icon(Icons.more_vert),
      onSelected: (v) {
        if (v == 'eliminar') {
          _eliminar(context, tarjeta, it);
        } else if (v != 'ayuda' && _abrirEditor(context, it)) {
          return;
        } else {
          final directo = '${(Map<String, dynamic>.from((it['acciones'] as Map?) ?? const {}))[v] ?? ''}';
          // «@@boton» = saltar directo al espacio del asistente (lo interpreta main.dart); si no hay, va el mensaje de texto.
          widget.onAssistant(directo.isNotEmpty ? '@@$directo' : '${msg[v] ?? 'Necesito ayuda con mi publicación'}');
        }
      },
      itemBuilder: (_) => [
        const PopupMenuItem(value: 'revisar', child: Text('👁 Revisar')),
        const PopupMenuItem(value: 'modificar', child: Text('✏️ Modificar')),
        const PopupMenuItem(value: 'ayuda', child: Text('💬 Pedir ayuda')),
        if (it['eliminable'] == true && widget.post != null)
          const PopupMenuItem(value: 'eliminar', child: Text('🗑 Eliminar', style: TextStyle(color: Color(0xffb3261e)))),
      ],
    );
  }

  /// Restaurantes y tiendas abren su panel visual; ventas, compras, trueques, servicios e inmuebles abren el editor de publicaciones.
  bool _abrirEditor(BuildContext context, Map<String, dynamic> it) {
    final post = widget.post;
    final bytes = widget.bytes;
    final tipo = '${it['tipo']}';
    final id = int.tryParse('${it['id']}');
    if (post == null || id == null) return false;
    if ((tipo == 'restaurante' || tipo == 'tienda') && bytes != null) {
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => PanelNegocioPage(tipo: tipo, negocioId: id, get: widget.get, post: post, bytes: bytes)));
      return true;
    }
    if (tipo == 'solicitud') {
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => EditorPublicacionPage(solicitudId: id, get: widget.get, post: post)));
      return true;
    }
    return false;
  }

  Future<void> _eliminar(BuildContext context, Map<String, dynamic> tarjeta, Map<String, dynamic> it) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('¿Eliminar «${it['titulo'] ?? 'esta publicación'}»?'),
        content: const Text('Dejará de aparecer en CIRCULA y no podrás recuperarla desde aquí.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Sí, eliminar')),
        ],
      ),
    );
    if (ok != true || widget.post == null) return;
    try {
      final r = Map<String, dynamic>.from(await widget.post!('/app/servicios/eliminar', {'tipo': it['tipo'], 'id': it['id'], 'confirmo': true}) as Map);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('${r['mensaje'] ?? 'Listo, la eliminamos.'}')));
      await _cargar();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'.replaceFirst('Exception: ', ''))));
    }
  }

  List<String> _lista(Object? v) => [for (final x in (v as List?) ?? const []) '$x'];

  Widget _servicio(BuildContext context, Map<String, dynamic> s) {
    final pasos = _lista(s['pasos_pendientes']);
    final beneficios = _lista(s['beneficios']);
    final accion = Map<String, dynamic>.from((s['accion'] as Map?) ?? const {});
    final pendiente = '${s['estado']}' == 'pendiente';
    final items = [for (final i in (s['items'] as List?) ?? const []) Map<String, dynamic>.from(i as Map)];
    return Card(
      margin: const EdgeInsets.only(top: 10),
      color: pendiente ? const Color(0xfffff8e6) : null,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Text('${s['icono'] ?? ''} ${s['titulo'] ?? ''}',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w800)),
                ),
                if (s['menu_en_tarjeta'] == true && items.length == 1) _menu3(context, s, items.first),
              ],
            ),
            const SizedBox(height: 4),
            Text('${s['resumen'] ?? ''}'),
            if (s['menu_en_tarjeta'] != true)
              for (final it in items)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Row(
                    children: [
                      Expanded(child: Text('• ${it['titulo'] ?? '#${it['id']}'}')),
                      _menu3(context, s, it),
                    ],
                  ),
                ),
            if (pasos.isNotEmpty) ...[
              const SizedBox(height: 8),
              const Text('Te hace falta:', style: TextStyle(fontWeight: FontWeight.w700)),
              for (final p in pasos) Text('• $p'),
            ],
            if (beneficios.isNotEmpty) ...[
              const SizedBox(height: 8),
              const Text('Beneficios de tu plan:', style: TextStyle(fontWeight: FontWeight.w700)),
              for (final b in beneficios) Text(b, style: const TextStyle(fontSize: 13)),
            ],
            const SizedBox(height: 8),
            Align(
              alignment: Alignment.centerLeft,
              child: OutlinedButton(
                onPressed: () => widget.onAssistant('${accion['mensaje'] ?? 'Quiero gestionar mis servicios'}'),
                child: Text('${accion['texto'] ?? 'Gestionar con el asistente'}'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_cargando) return const Padding(padding: EdgeInsets.all(12), child: Center(child: CircularProgressIndicator()));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Mis servicios', style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 2),
        const Text('Lo que usas con CIRCULA y lo que te falta para que funcione al 100%. Usa los 3 puntos de cada publicación para revisarla, modificarla, pedir ayuda o eliminarla.',
            style: TextStyle(fontSize: 13)),
        if (_error.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_error)),
        for (final s in _items) _servicio(context, s),
      ],
    );
  }
}

/// «Estado de tus publicaciones»: barras sencillas + alertas del asistente (p. ej. «Llega a más clientes en la vitrina VIP»).
class EstadoPublicacionesCard extends StatefulWidget {
  const EstadoPublicacionesCard({super.key, required this.get, required this.onAssistant});

  final Future<dynamic> Function(String path) get;
  final void Function(String mensaje) onAssistant;

  @override
  State<EstadoPublicacionesCard> createState() => _EstadoPublicacionesCardState();
}

class _EstadoPublicacionesCardState extends State<EstadoPublicacionesCard> {
  Map<String, dynamic>? _d;

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  Future<void> _cargar() async {
    try {
      final r = Map<String, dynamic>.from(await widget.get('/app/publicaciones/estado') as Map);
      if (mounted) setState(() => _d = r);
    } catch (_) {
      // sin gráfica: no es crítico
    }
  }

  Color _color(String c) {
    switch (c) {
      case 'verde':
        return const Color(0xff2fbf8f);
      case 'amarillo':
        return const Color(0xfff2b705);
      case 'rojo':
        return const Color(0xffe5484d);
      default:
        return const Color(0xff3b82f6);
    }
  }

  @override
  Widget build(BuildContext context) {
    final d = _d;
    if (d == null || d['hay_publicaciones'] != true) return const SizedBox.shrink();
    final barras = [for (final b in (d['barras'] as List? ?? const [])) Map<String, dynamic>.from(b as Map)];
    final alertas = [for (final a in (d['alertas'] as List? ?? const [])) Map<String, dynamic>.from(a as Map)];
    var maximo = 1;
    for (final b in barras) {
      final v = (b['valor'] as num?)?.toInt() ?? 0;
      if (v > maximo) maximo = v;
    }
    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Estado de tus publicaciones', style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        for (final b in barras)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 3),
            child: Row(children: [
              SizedBox(width: 130, child: Text('${b['etiqueta']}', style: const TextStyle(fontSize: 13))),
              Expanded(
                child: LayoutBuilder(
                  builder: (context, c) {
                    final v = (b['valor'] as num?)?.toInt() ?? 0;
                    final ancho = v == 0 ? 3.0 : (c.maxWidth * v / maximo).clamp(3.0, c.maxWidth);
                    return Align(
                      alignment: Alignment.centerLeft,
                      child: Container(
                        width: ancho,
                        height: 14,
                        decoration: BoxDecoration(color: _color('${b['color']}'), borderRadius: BorderRadius.circular(8)),
                      ),
                    );
                  },
                ),
              ),
              SizedBox(width: 30, child: Text('${b['valor']}', textAlign: TextAlign.end, style: const TextStyle(fontWeight: FontWeight.w700))),
            ]),
          ),
        for (final a in alertas)
          Card(
            margin: const EdgeInsets.only(top: 10),
            color: const Color(0xffeef9f4),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('🔔 ${a['titulo']}', style: const TextStyle(fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text('${a['texto']}'),
                const SizedBox(height: 8),
                OutlinedButton(
                  onPressed: () => widget.onAssistant('${(a['accion'] as Map?)?['mensaje'] ?? 'Quiero mejorar mis publicaciones'}'),
                  child: Text('${(a['accion'] as Map?)?['texto'] ?? 'Hablar con el asistente'}'),
                ),
              ]),
            ),
          ),
      ]),
    );
  }
}

/// «Estado de tu pedido»: las 4 fases en verde / amarillo / rojo. Solo aparece si el cliente compró o vendió algo.
class EstadoPedidoCard extends StatefulWidget {
  const EstadoPedidoCard({super.key, required this.get});

  final Future<dynamic> Function(String path) get;

  @override
  State<EstadoPedidoCard> createState() => _EstadoPedidoCardState();
}

class _EstadoPedidoCardState extends State<EstadoPedidoCard> {
  List<Map<String, dynamic>> _items = const [];

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  Future<void> _cargar() async {
    try {
      final r = Map<String, dynamic>.from(await widget.get('/app/pedidos') as Map);
      if (!mounted) return;
      setState(() => _items = [for (final i in (r['items'] as List? ?? const [])) Map<String, dynamic>.from(i as Map)]);
    } catch (_) {
      // sin pedidos: no es crítico
    }
  }

  String _lineaFase(Map<String, dynamic> f) {
    final motivo = '${f['motivo'] ?? ''}';
    return '${f['nombre']}: ${f['texto']}${motivo.isEmpty ? '' : ' — $motivo'}';
  }

  Color _color(String c) {
    switch (c) {
      case 'verde':
        return const Color(0xff2fbf8f);
      case 'amarillo':
        return const Color(0xfff2b705);
      case 'rojo':
        return const Color(0xffe5484d);
      default:
        return const Color(0xffc9d3d0);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_items.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Estado de tu pedido', style: Theme.of(context).textTheme.titleMedium),
        for (final p in _items)
          Card(
            margin: const EdgeInsets.only(top: 10),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('📦 ${p['codigo']} · ${p['descripcion'] ?? 'Pedido'} (${p['rol'] == 'vendedor' ? 'vendes' : 'compras'})',
                    style: const TextStyle(fontWeight: FontWeight.w800)),
                if ('${p['aviso'] ?? ''}'.isNotEmpty) Text('🟡 ${p['aviso']}'),
                for (final f in (p['fases'] as List? ?? const []))
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Row(children: [
                      Container(width: 14, height: 14, decoration: BoxDecoration(color: _color('${f['color']}'), shape: BoxShape.circle)),
                      const SizedBox(width: 8),
                      Expanded(child: Text(_lineaFase(Map<String, dynamic>.from(f as Map)))),
                    ]),
                  ),
              ]),
            ),
          ),
      ]),
    );
  }
}
