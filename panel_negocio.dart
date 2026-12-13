import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

/// Panel de menú (restaurantes) y de productos (tiendas) + editor de publicaciones.
/// `get`, `post` y `bytes` los entrega main.dart con la sesión de la cuenta. El servidor valida todo (dueño, precios, fotos, opciones).
typedef PanelGet = Future<dynamic> Function(String path);
typedef PanelPost = Future<dynamic> Function(String path, Map<String, dynamic> body);
typedef PanelBytes = Future<Uint8List> Function(String path);

String _err(Object e) => '$e'.replaceFirst('Exception: ', '').replaceFirst('ApiException: ', '');

String _cop(dynamic v) {
  final n = (v is num) ? v.round() : int.tryParse('$v') ?? 0;
  return '\$' + n.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (m) => '.');
}

Map<String, dynamic> _m(dynamic v) => Map<String, dynamic>.from((v as Map?) ?? const {});
List<Map<String, dynamic>> _l(dynamic v) => ((v as List?) ?? const []).map((e) => _m(e)).toList();

void _aviso(BuildContext c, String t) => ScaffoldMessenger.of(c).showSnackBar(SnackBar(content: Text(t)));

/// Foto del producto (se descarga con la sesión; si no hay, muestra un icono).
class _FotoPanel extends StatefulWidget {
  const _FotoPanel({required this.bytes, required this.path, required this.tiene, this.alto = 110});
  final PanelBytes bytes;
  final String path;
  final bool tiene;
  final double alto;
  @override
  State<_FotoPanel> createState() => _FotoPanelState();
}

class _FotoPanelState extends State<_FotoPanel> {
  Uint8List? _datos;

  @override
  void initState() {
    super.initState();
    if (widget.tiene) {
      widget.bytes(widget.path).then((b) {
        if (mounted) setState(() => _datos = b);
      }).catchError((_) {});
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: widget.alto,
      width: double.infinity,
      color: const Color(0xffe6f3ec),
      child: _datos != null ? Image.memory(_datos!, fit: BoxFit.cover) : const Center(child: Icon(Icons.photo_camera_outlined, color: Color(0xff51706a))),
    );
  }
}

class PanelNegocioPage extends StatefulWidget {
  const PanelNegocioPage({super.key, required this.tipo, required this.negocioId, required this.get, required this.post, required this.bytes});
  final String tipo; // 'restaurante' | 'tienda'
  final int negocioId;
  final PanelGet get;
  final PanelPost post;
  final PanelBytes bytes;

  @override
  State<PanelNegocioPage> createState() => _PanelNegocioPageState();
}

class _PanelNegocioPageState extends State<PanelNegocioPage> {
  Map<String, dynamic>? _d;
  String? _error;
  bool _cargando = true;

  bool get _rest => widget.tipo == 'restaurante';
  String get _base => '/app/panel/${widget.tipo}/${widget.negocioId}';

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  Future<void> _cargar() async {
    setState(() => _cargando = true);
    try {
      final r = _m(await widget.get(_base));
      if (mounted) setState(() { _d = r; _error = null; _cargando = false; });
    } catch (e) {
      if (mounted) setState(() { _error = _err(e); _cargando = false; });
    }
  }

  Future<Map<String, dynamic>?> _enviar(String accion, Map<String, dynamic> body) async {
    try {
      return _m(await widget.post('$_base/$accion', body));
    } catch (e) {
      if (mounted) _aviso(context, _err(e));
      return null;
    }
  }

  Map<String, dynamic> _comoCuerpo(Map<String, dynamic> p, Map<String, dynamic> extra) => {
        'id': p['id'],
        'categoria_id': p['categoria_id'],
        'nombre': p['nombre'],
        'descripcion': p['descripcion'],
        'precio_cop': p['precio_cop'],
        'gramaje': p['gramaje'],
        'stock': p['stock'],
        'extras': p['extras'],
        ...extra,
      };

  @override
  Widget build(BuildContext context) {
    final d = _d;
    return Scaffold(
      appBar: AppBar(title: Text(d == null ? (_rest ? 'Mi menú' : 'Mis productos') : '${_rest ? '🍽️ Menú de' : '🛍️ Productos de'} ${_m(d['negocio'])['nombre']}')),
      body: _cargando
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Padding(padding: const EdgeInsets.all(24), child: Text('$_error\n\nSi tu negocio aún está en revisión, podrás usar el panel cuando sea aprobado.', textAlign: TextAlign.center)))
              : RefreshIndicator(onRefresh: _cargar, child: _cuerpo(d!)),
    );
  }

  Widget _cuerpo(Map<String, dynamic> d) {
    final cats = _l(d['categorias']);
    return ListView(
      padding: const EdgeInsets.all(12),
      children: [
        _borrador(d, cats),
        for (final c in cats) ...[
          Padding(padding: const EdgeInsets.only(top: 16, bottom: 6), child: Text('${c['nombre']}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800))),
          for (final p in _l(c['productos'])) _tarjeta(p, c),
          OutlinedButton.icon(
            onPressed: () => _formulario(null, c),
            icon: const Icon(Icons.add),
            label: Text(_rest ? 'Agregar plato' : 'Agregar producto'),
          ),
        ],
        if (_rest)
          Padding(
            padding: const EdgeInsets.only(top: 16),
            child: TextButton.icon(onPressed: _nuevaCategoria, icon: const Icon(Icons.create_new_folder_outlined), label: const Text('Nueva categoría (ej. Bebidas, Postres)')),
          ),
        const SizedBox(height: 40),
      ],
    );
  }

  Widget _borrador(Map<String, dynamic> d, List<Map<String, dynamic>> cats) {
    final b = _m(d['borrador']);
    final avisos = ((b['avisos'] as List?) ?? const []).map((e) => '$e').toList();
    final pub = b['publicados'] ?? 0;
    return Card(
      child: ExpansionTile(
        leading: const Icon(Icons.edit_note),
        title: Text('Borrador: así va quedando ($pub de ${b['total'] ?? 0} visibles)', style: const TextStyle(fontWeight: FontWeight.w800)),
        subtitle: (pub is num && pub > 0) ? Text('${_cop(b['precio_min'])} a ${_cop(b['precio_max'])}') : null,
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (avisos.isEmpty) const Text('✅ Todo listo: nada pendiente.', style: TextStyle(color: Color(0xff1d7a55), fontWeight: FontWeight.w700)),
          for (final a in avisos) Text('• $a', style: const TextStyle(color: Color(0xff8a5a00))),
          for (final c in cats) ...[
            if (_l(c['productos']).any((p) => p['disponible'] == true)) Padding(padding: const EdgeInsets.only(top: 8), child: Text('${c['nombre']}', style: const TextStyle(fontWeight: FontWeight.w800))),
            for (final p in _l(c['productos']).where((p) => p['disponible'] == true))
              Text('${p['nombre']} — ${_cop(p['precio_cop'])}${_l(p['grupos']).isEmpty ? '' : '  [${_l(p['grupos']).map((g) => g['nombre']).join(' · ')}]'}'),
          ],
        ],
      ),
    );
  }

  Widget _tarjeta(Map<String, dynamic> p, Map<String, dynamic> cat) {
    final on = p['disponible'] == true;
    final etiquetas = <String>['${p['estado']}', if (p['stock'] != null) '${p['stock']} uds', ..._l(p['grupos']).map((g) => '${g['nombre']}')];
    return Opacity(
      opacity: on ? 1 : 0.6,
      child: Card(
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => _formulario(p, cat),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(width: 110, child: _FotoPanel(bytes: widget.bytes, path: '$_base/foto/${p['id']}', tiene: p['tiene_foto'] == true, alto: 110)),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(10),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${p['nombre']}', style: const TextStyle(fontWeight: FontWeight.w800)),
                  Text(_cop(p['precio_cop']), style: const TextStyle(color: Color(0xff1d7a55), fontWeight: FontWeight.w800)),
                  Text(('${p['descripcion'] ?? ''}').isEmpty ? '(sin descripción)' : '${p['descripcion']}', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xff51706a), fontSize: 13)),
                  Wrap(spacing: 4, children: [for (final e in etiquetas) Chip(label: Text(e, style: const TextStyle(fontSize: 11)), visualDensity: VisualDensity.compact, padding: EdgeInsets.zero)]),
                ]),
              ),
            ),
            Column(children: [
              Switch(value: on, onChanged: (v) => _alternar(p, v)),
              IconButton(icon: const Icon(Icons.delete_outline, color: Color(0xffb3261e)), tooltip: 'Eliminar', onPressed: () => _eliminar(p)),
            ]),
          ]),
        ),
      ),
    );
  }

  Future<void> _alternar(Map<String, dynamic> p, bool v) async {
    if (!_rest && v && p['stock'] == 0) {
      final uds = await _pedirTexto('¿Cuántas unidades tienes?', numero: true);
      if (uds == null || uds.isEmpty) return;
      final r = await _enviar('producto', _comoCuerpo(p, {'stock': int.tryParse(uds) ?? 0}));
      if (r == null) return;
    }
    final r = await _enviar('disponible', {'id': p['id'], 'activo': v});
    if (r != null) await _cargar();
  }

  Future<void> _eliminar(Map<String, dynamic> p) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('¿Eliminar «${p['nombre']}»?'),
        actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')), TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Eliminar'))],
      ),
    );
    if (ok != true) return;
    final r = await _enviar('producto_eliminar', {'id': p['id']});
    if (r != null) await _cargar();
  }

  Future<String?> _pedirTexto(String titulo, {bool numero = false}) {
    final c = TextEditingController();
    return showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(titulo),
        content: TextField(controller: c, autofocus: true, keyboardType: numero ? TextInputType.number : TextInputType.text),
        actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancelar')), TextButton(onPressed: () => Navigator.pop(ctx, c.text.trim()), child: const Text('Aceptar'))],
      ),
    );
  }

  Future<void> _nuevaCategoria() async {
    final n = await _pedirTexto('Nombre de la categoría');
    if (n == null || n.isEmpty) return;
    final r = await _enviar('categoria', {'nombre': n});
    if (r != null) await _cargar();
  }

  Future<void> _formulario(Map<String, dynamic>? p, Map<String, dynamic> cat, {bool irAOpciones = false}) async {
    final d = _d!;
    final cambio = await Navigator.of(context).push<dynamic>(MaterialPageRoute(
      fullscreenDialog: true,
      builder: (_) => _FormularioProducto(
        tipo: widget.tipo,
        base: _base,
        producto: p,
        categoria: cat,
        extrasCampos: _m(d['extras_campos']),
        clases: _m(d['clases_grupo']),
        todos: [for (final c in _l(d['categorias'])) ..._l(c['productos'])],
        post: widget.post,
        bytes: widget.bytes,
      ),
    ));
    if (cambio == null) return;
    await _cargar();
    // Producto nuevo: se reabre para que pueda agregar toppings, tamaños, bebidas y combos.
    if (cambio is int && mounted && _d != null) {
      for (final c in _l(_d!['categorias'])) {
        for (final x in _l(c['productos'])) {
          if (x['id'] == cambio) { await _formulario(x, c); return; }
        }
      }
    }
  }
}

class _FormularioProducto extends StatefulWidget {
  const _FormularioProducto({required this.tipo, required this.base, required this.producto, required this.categoria, required this.extrasCampos, required this.clases, required this.todos, required this.post, required this.bytes});
  final String tipo;
  final String base;
  final Map<String, dynamic>? producto;
  final Map<String, dynamic> categoria;
  final Map<String, dynamic> extrasCampos;
  final Map<String, dynamic> clases;
  final List<Map<String, dynamic>> todos;
  final PanelPost post;
  final PanelBytes bytes;

  @override
  State<_FormularioProducto> createState() => _FormularioProductoState();
}

class _FormularioProductoState extends State<_FormularioProducto> {
  late final _nombre = TextEditingController(text: '${widget.producto?['nombre'] ?? ''}');
  late final _desc = TextEditingController(text: '${widget.producto?['descripcion'] ?? ''}');
  late final _precio = TextEditingController(text: widget.producto == null ? '' : '${widget.producto!['precio_cop']}');
  late final _gram = TextEditingController(text: '${widget.producto?['gramaje'] ?? ''}');
  late final _stock = TextEditingController(text: widget.producto?['stock'] == null ? '' : '${widget.producto!['stock']}');
  final Map<String, dynamic> _extras = {};
  final _picker = ImagePicker();
  Uint8List? _foto;
  String? _error;
  bool _guardando = false;
  bool _huboCambios = false;

  bool get _rest => widget.tipo == 'restaurante';
  bool get _nuevo => widget.producto == null;

  @override
  void initState() {
    super.initState();
    final ex = _m(widget.producto?['extras']);
    widget.extrasCampos.forEach((k, v) {
      _extras[k] = ex[k] ?? (_m(v)['tipo'] == 'bool' ? false : '');
    });
  }

  Future<void> _elegirFoto() async {
    final origen = await showModalBottomSheet<ImageSource>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          ListTile(leading: const Icon(Icons.photo_library_outlined), title: const Text('Elegir de la galería'), onTap: () => Navigator.pop(ctx, ImageSource.gallery)),
          ListTile(leading: const Icon(Icons.photo_camera_outlined), title: const Text('Tomar una foto'), onTap: () => Navigator.pop(ctx, ImageSource.camera)),
        ]),
      ),
    );
    if (origen == null) return;
    try {
      final x = await _picker.pickImage(source: origen, maxWidth: 1280, maxHeight: 1280, imageQuality: 85);
      if (x == null) return;
      final b = await x.readAsBytes();
      if (b.length > 5 * 1024 * 1024) { setState(() => _error = 'La foto pesa más de 5 MB. Elige una más liviana.'); return; }
      setState(() { _foto = b; _error = null; });
    } catch (e) {
      setState(() => _error = 'No pudimos abrir la foto: ${_err(e)}');
    }
  }

  Future<void> _guardar() async {
    setState(() { _guardando = true; _error = null; });
    try {
      final r = _m(await widget.post('${widget.base}/producto', {
        if (!_nuevo) 'id': widget.producto!['id'],
        'categoria_id': widget.categoria['id'],
        'nombre': _nombre.text,
        'descripcion': _desc.text,
        'precio_cop': _precio.text,
        'gramaje': _gram.text,
        'stock': _stock.text,
        if (_foto != null) 'foto_b64': base64Encode(_foto!),
        'extras': _extras,
      }));
      if (!mounted) return;
      if (r['estado'] != null && r['estado'] != 'publicado') _aviso(context, 'Guardado. Estado: ${r['estado']}. Los cambios de nombre, descripción o foto se revisan antes de mostrarse.');
      Navigator.pop(context, _nuevo ? (r['id'] as int?) ?? 1 : true);
    } catch (e) {
      if (mounted) setState(() { _error = _err(e); _guardando = false; });
    }
  }

  Widget _campo(Map<String, dynamic> producto, String k, Map<String, dynamic> r) {
    final tipo = '${r['tipo']}';
    final rot = '${r['rotulo']}';
    if (tipo == 'bool') {
      return SwitchListTile(title: Text(rot), value: _extras[k] == true, onChanged: (v) => setState(() => _extras[k] = v), contentPadding: EdgeInsets.zero);
    }
    if (tipo == 'lista') {
      final vals = ((r['valores'] as List?) ?? const []).map((e) => '$e').toList();
      return DropdownButtonFormField<String>(
        value: vals.contains('${_extras[k]}') ? '${_extras[k]}' : '',
        decoration: InputDecoration(labelText: rot),
        items: [for (final v in vals) DropdownMenuItem(value: v, child: Text(v.isEmpty ? '—' : v))],
        onChanged: (v) => _extras[k] = v ?? '',
      );
    }
    return TextFormField(
      initialValue: '${_extras[k] ?? ''}',
      decoration: InputDecoration(labelText: rot, hintText: tipo == 'fecha' ? 'AAAA-MM-DD' : null),
      keyboardType: tipo == 'entero' ? TextInputType.number : TextInputType.text,
      onChanged: (v) => _extras[k] = v,
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.producto;
    return Scaffold(
        appBar: AppBar(
          title: Text('${_nuevo ? 'Nuevo' : 'Editar'} ${_rest ? 'plato' : 'producto'}'),
          leading: IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context, _huboCambios ? true : null)),
        ),
        body: ListView(padding: const EdgeInsets.all(16), children: [
          GestureDetector(
            onTap: _elegirFoto,
            child: Container(
              height: 170,
              decoration: BoxDecoration(color: const Color(0xfff0faf5), border: Border.all(color: const Color(0xff2fbf8f), width: 2), borderRadius: BorderRadius.circular(14)),
              clipBehavior: Clip.antiAlias,
              child: _foto != null
                  ? Image.memory(_foto!, fit: BoxFit.cover, width: double.infinity)
                  : (p != null && p['tiene_foto'] == true)
                      ? _FotoPanel(bytes: widget.bytes, path: '${widget.base}/foto/${p['id']}', tiene: true, alto: 170)
                      : const Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Icon(Icons.add_a_photo_outlined, size: 36), SizedBox(height: 6), Text('Toca para subir una foto')])),
            ),
          ),
          const SizedBox(height: 12),
          TextField(controller: _nombre, maxLength: 80, decoration: const InputDecoration(labelText: 'Nombre')),
          TextField(controller: _desc, maxLength: 400, maxLines: 3, decoration: const InputDecoration(labelText: 'Descripción')),
          TextField(controller: _precio, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Precio (COP)')),
          if (!_rest) ...[
            TextField(controller: _gram, maxLength: 60, decoration: const InputDecoration(labelText: 'Peso / presentación (ej. 500 g)')),
            TextField(controller: _stock, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Unidades disponibles (vacío = sin control)')),
          ],
          if (widget.extrasCampos.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(_rest ? 'Datos del plato' : 'Datos del producto', style: const TextStyle(fontWeight: FontWeight.w800)),
            for (final e in widget.extrasCampos.entries) _campo(p ?? const {}, e.key, _m(e.value)),
          ],
          if (_error != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_error!, style: const TextStyle(color: Color(0xffb3261e), fontWeight: FontWeight.w700))),
          const SizedBox(height: 12),
          FilledButton.icon(onPressed: _guardando ? null : _guardar, icon: const Icon(Icons.save_outlined), label: Text(_guardando ? 'Guardando…' : 'Guardar')),
          if (_nuevo) const Padding(padding: EdgeInsets.only(top: 8), child: Text('Después de guardar podrás agregar toppings, tamaños, bebidas y combos.', style: TextStyle(color: Color(0xff8a5a00)))),
          if (!_nuevo) ...[
            const Divider(height: 32),
            const Text('🧩 Opciones: toppings, tamaños, bebidas y combos', style: TextStyle(fontWeight: FontWeight.w800)),
            for (final g in _l(p!['grupos']))
              Card(
                child: ListTile(
                  title: Text('${g['nombre']} · ${widget.clases['${g['clase']}'] ?? g['clase']}'),
                  subtitle: Text('Elige de ${g['min']} a ${g['max']}: ${_l(g['opciones']).map((o) => '${o['nombre']}${(o['precio_extra_cop'] ?? 0) == 0 ? '' : ' (+${_cop(o['precio_extra_cop'])})'}').join(', ')}'),
                  onTap: () => _grupo(g),
                  trailing: PopupMenuButton<String>(
                    onSelected: (v) => v == 'copiar' ? _copiar(g) : _quitar(g),
                    itemBuilder: (_) => const [PopupMenuItem(value: 'copiar', child: Text('Copiar a otros')), PopupMenuItem(value: 'quitar', child: Text('Quitar'))],
                  ),
                ),
              ),
            OutlinedButton.icon(onPressed: () => _grupo(null), icon: const Icon(Icons.add), label: const Text('Agregar grupo de opciones')),
          ],
          const SizedBox(height: 40),
        ]),
    );
  }

  Future<void> _quitar(Map<String, dynamic> g) async {
    try {
      await widget.post('${widget.base}/grupo_eliminar', {'id': g['id']});
      if (mounted) Navigator.pop(context, widget.producto!['id']);
    } catch (e) {
      if (mounted) _aviso(context, _err(e));
    }
  }

  Future<void> _copiar(Map<String, dynamic> g) async {
    final otros = widget.todos.where((x) => x['id'] != widget.producto!['id']).toList();
    final marcados = <int>{};
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, set) => AlertDialog(
          title: const Text('Copiar a…'),
          content: SizedBox(
            width: 320,
            child: ListView(shrinkWrap: true, children: [
              for (final x in otros)
                CheckboxListTile(title: Text('${x['nombre']}'), value: marcados.contains(x['id']), onChanged: (v) => set(() => v == true ? marcados.add(x['id'] as int) : marcados.remove(x['id']))),
            ]),
          ),
          actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')), TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Copiar'))],
        ),
      ),
    );
    if (ok != true || marcados.isEmpty) return;
    try {
      await widget.post('${widget.base}/grupo_copiar', {'id': g['id'], 'producto_ids': marcados.toList()});
      if (mounted) Navigator.pop(context, widget.producto!['id']);
    } catch (e) {
      if (mounted) _aviso(context, _err(e));
    }
  }

  Future<void> _grupo(Map<String, dynamic>? g) async {
    final r = await Navigator.of(context).push<bool>(MaterialPageRoute(
      fullscreenDialog: true,
      builder: (_) => _FormularioGrupo(grupo: g, productoId: widget.producto!['id'] as int, clases: widget.clases, base: widget.base, post: widget.post),
    ));
    if (r == true && mounted) Navigator.pop(context, widget.producto!['id']);
  }
}

class _FormularioGrupo extends StatefulWidget {
  const _FormularioGrupo({required this.grupo, required this.productoId, required this.clases, required this.base, required this.post});
  final Map<String, dynamic>? grupo;
  final int productoId;
  final Map<String, dynamic> clases;
  final String base;
  final PanelPost post;

  @override
  State<_FormularioGrupo> createState() => _FormularioGrupoState();
}

class _FormularioGrupoState extends State<_FormularioGrupo> {
  late final _nombre = TextEditingController(text: '${widget.grupo?['nombre'] ?? ''}');
  late String _clase = '${widget.grupo?['clase'] ?? 'adicional'}';
  late final _min = TextEditingController(text: '${widget.grupo?['min'] ?? 0}');
  late final _max = TextEditingController(text: '${widget.grupo?['max'] ?? 3}');
  final List<List<TextEditingController>> _ops = [];
  String? _error;

  @override
  void initState() {
    super.initState();
    final ops = _l(widget.grupo?['opciones']);
    if (ops.isEmpty) {
      _ops.add([TextEditingController(), TextEditingController(text: '0')]);
      _ops.add([TextEditingController(), TextEditingController(text: '0')]);
    }
    for (final o in ops) {
      _ops.add([TextEditingController(text: '${o['nombre']}'), TextEditingController(text: '${o['precio_extra_cop'] ?? 0}')]);
    }
  }

  Future<void> _guardar() async {
    try {
      await widget.post('${widget.base}/grupo', {
        if (widget.grupo != null) 'id': widget.grupo!['id'],
        'producto_id': widget.productoId,
        'nombre': _nombre.text,
        'clase': _clase,
        'min': _min.text,
        'max': _max.text,
        'opciones': [for (final o in _ops) if (o[0].text.trim().isNotEmpty) {'nombre': o[0].text, 'precio_extra_cop': o[1].text}],
      });
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) setState(() => _error = _err(e));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.grupo == null ? 'Nuevo grupo de opciones' : 'Editar grupo'), leading: IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context, false))),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        TextField(controller: _nombre, maxLength: 60, decoration: const InputDecoration(labelText: 'Nombre (ej. Toppings, Tamaño, Bebida)')),
        DropdownButtonFormField<String>(
          value: widget.clases.containsKey(_clase) ? _clase : 'adicional',
          decoration: const InputDecoration(labelText: 'Tipo'),
          isExpanded: true,
          items: [for (final e in widget.clases.entries) DropdownMenuItem(value: e.key, child: Text('${e.value}', overflow: TextOverflow.ellipsis))],
          onChanged: (v) => setState(() {
            _clase = v ?? 'adicional';
            if (_clase == 'obligatoria') { _min.text = '1'; _max.text = '1'; }
          }),
        ),
        Row(children: [
          Expanded(child: TextField(controller: _min, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Mínimo a elegir'))),
          const SizedBox(width: 12),
          Expanded(child: TextField(controller: _max, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Máximo a elegir'))),
        ]),
        const SizedBox(height: 12),
        const Text('Opciones y precio extra (COP)', style: TextStyle(fontWeight: FontWeight.w800)),
        for (var i = 0; i < _ops.length; i++)
          Row(children: [
            Expanded(flex: 3, child: TextField(controller: _ops[i][0], decoration: const InputDecoration(hintText: 'Opción'))),
            const SizedBox(width: 8),
            Expanded(flex: 2, child: TextField(controller: _ops[i][1], keyboardType: TextInputType.number, decoration: const InputDecoration(hintText: '+ precio'))),
            IconButton(icon: const Icon(Icons.close), onPressed: () => setState(() => _ops.removeAt(i))),
          ]),
        TextButton.icon(onPressed: () => setState(() => _ops.add([TextEditingController(), TextEditingController(text: '0')])), icon: const Icon(Icons.add), label: const Text('Opción')),
        if (_error != null) Text(_error!, style: const TextStyle(color: Color(0xffb3261e), fontWeight: FontWeight.w700)),
        const SizedBox(height: 8),
        FilledButton(onPressed: _guardar, child: const Text('Guardar grupo')),
      ]),
    );
  }
}

/// Editor de publicaciones (venta, compra, trueque, servicios, inmuebles…): título, descripción y precio.
class EditorPublicacionPage extends StatefulWidget {
  const EditorPublicacionPage({super.key, required this.solicitudId, required this.get, required this.post});
  final int solicitudId;
  final PanelGet get;
  final PanelPost post;

  @override
  State<EditorPublicacionPage> createState() => _EditorPublicacionPageState();
}

class _EditorPublicacionPageState extends State<EditorPublicacionPage> {
  final _t = TextEditingController();
  final _d = TextEditingController();
  final _p = TextEditingController();
  bool _cargando = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    widget.get('/app/publicaciones/${widget.solicitudId}').then((r) {
      final c = _m(_m(r)['campos']);
      if (!mounted) return;
      setState(() { _t.text = '${c['titulo'] ?? ''}'; _d.text = '${c['descripcion'] ?? ''}'; _p.text = '${c['precio'] ?? ''}'; _cargando = false; });
    }).catchError((e) {
      if (mounted) setState(() { _error = _err(e); _cargando = false; });
    });
  }

  Future<void> _guardar() async {
    try {
      final r = _m(await widget.post('/app/publicaciones/${widget.solicitudId}/editar', {'titulo': _t.text, 'descripcion': _d.text, 'precio': _p.text}));
      if (!mounted) return;
      _aviso(context, '${r['mensaje'] ?? 'Guardado.'}');
      Navigator.pop(context);
    } catch (e) {
      if (mounted) setState(() => _error = _err(e));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('✏️ Modificar mi publicación')),
      body: _cargando
          ? const Center(child: CircularProgressIndicator())
          : ListView(padding: const EdgeInsets.all(16), children: [
              TextField(controller: _t, maxLength: 120, decoration: const InputDecoration(labelText: 'Título')),
              TextField(controller: _d, maxLength: 600, maxLines: 5, decoration: const InputDecoration(labelText: 'Descripción')),
              TextField(controller: _p, maxLength: 40, decoration: const InputDecoration(labelText: 'Precio')),
              const Text('Al guardar, nuestro equipo revisa la publicación otra vez antes de mostrarla. Para cambiar las fotos, usa el asistente.', style: TextStyle(color: Color(0xff8a5a00))),
              if (_error != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_error!, style: const TextStyle(color: Color(0xffb3261e), fontWeight: FontWeight.w700))),
              const SizedBox(height: 12),
              FilledButton(onPressed: _cargando ? null : _guardar, child: const Text('Guardar cambios')),
            ]),
    );
  }
}
