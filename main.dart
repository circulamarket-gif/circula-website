import 'dart:async';
import 'dart:convert';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';
import 'package:url_launcher/url_launcher.dart';

import 'crm_screen.dart' show CrmPage;
import 'embajador_card.dart' show EmbajadorCard;
import 'ficha_plan_card.dart' show FichaPlanCard;
import 'carrito.dart';
import 'mi_sesion.dart' show EstadoPedidoCard, EstadoPublicacionesCard, MiSesionHeader, MisServiciosCard;
import 'vinculacion_card.dart' show VinculacionCard;

const _apiBase = String.fromEnvironment(
  'CIRCULA_API_BASE_URL',
  defaultValue: '',
);
const _chatApiBase = String.fromEnvironment(
  'CIRCULA_CHAT_API_BASE_URL',
  defaultValue: '',
);

String _defaultApiBase() =>
    !kIsWeb && defaultTargetPlatform == TargetPlatform.android
        ? 'http://10.0.2.2:5000/api/v1'
        : 'http://127.0.0.1:5000/api/v1';

String _normalizedApiBase(String configured) =>
    (configured.isEmpty ? _defaultApiBase() : configured)
        .replaceFirst(RegExp(r'/$'), '');

List<InlineSpan> _telegramTextSpans(String text) {
  final pattern =
      RegExp(r'```([\s\S]*?)```|\*([^*\n]+)\*|_([^_\n]+)_|~([^~\n]+)~');
  final spans = <InlineSpan>[];
  var last = 0;
  for (final match in pattern.allMatches(text)) {
    if (match.start > last) {
      spans.add(TextSpan(text: text.substring(last, match.start)));
    }
    final code = match.group(1);
    final bold = match.group(2);
    final italic = match.group(3);
    final strike = match.group(4);
    spans.add(TextSpan(
      text: code ?? bold ?? italic ?? strike ?? match.group(0) ?? '',
      style: code != null
          ? const TextStyle(fontFamily: 'monospace')
          : bold != null
              ? const TextStyle(fontWeight: FontWeight.w700)
              : italic != null
                  ? const TextStyle(fontStyle: FontStyle.italic)
                  : const TextStyle(decoration: TextDecoration.lineThrough),
    ));
    last = match.end;
  }
  if (last < text.length) spans.add(TextSpan(text: text.substring(last)));
  return spans;
}

const _circulaMint = Color(0xff42e9bf);
const _circulaMintDark = Color(0xff078b75);
const _circulaDeep = Color(0xff173e3d);
const _circulaInk = Color(0xff193333);
const _circulaMuted = Color(0xff617875);
const _circulaPaper = Color(0xfff5fffb);
const _circulaPrimary = Color(0xff087d6d);
const _circulaLine = Color(0xffd5efe5);

void main() {
  runApp(const CirculaApp());
}

class CirculaApp extends StatelessWidget {
  const CirculaApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'CIRCULA',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: _circulaMintDark,
          brightness: Brightness.light,
        ).copyWith(
          primary: _circulaPrimary,
          onPrimary: Colors.white,
          primaryContainer: const Color(0xffd6f5e9),
          onPrimaryContainer: _circulaDeep,
          secondary: _circulaMint,
          surface: Colors.white,
          onSurface: _circulaInk,
        ),
        scaffoldBackgroundColor: _circulaPaper,
        fontFamily: 'DM Sans',
        textTheme: ThemeData.light()
            .textTheme
            .apply(bodyColor: _circulaInk, displayColor: _circulaDeep)
            .copyWith(
              displayLarge: const TextStyle(
                fontFamily: 'Manrope',
                fontWeight: FontWeight.w800,
                color: _circulaDeep,
              ),
              displayMedium: const TextStyle(
                fontFamily: 'Manrope',
                fontWeight: FontWeight.w800,
                color: _circulaDeep,
              ),
              headlineLarge: const TextStyle(
                fontFamily: 'Manrope',
                fontWeight: FontWeight.w800,
                color: _circulaDeep,
              ),
              headlineMedium: const TextStyle(
                fontFamily: 'Manrope',
                fontWeight: FontWeight.w800,
                color: _circulaDeep,
              ),
              titleLarge: const TextStyle(
                fontFamily: 'Manrope',
                fontWeight: FontWeight.w700,
                color: _circulaDeep,
              ),
              titleMedium: const TextStyle(
                fontFamily: 'Manrope',
                fontWeight: FontWeight.w700,
                color: _circulaDeep,
              ),
            ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.white,
          foregroundColor: _circulaDeep,
          surfaceTintColor: Colors.transparent,
          elevation: 0,
          scrolledUnderElevation: 0,
        ),
        cardTheme: CardThemeData(
          color: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: _circulaLine),
          ),
        ),
        filledButtonTheme: FilledButtonThemeData(
          style: FilledButton.styleFrom(
            backgroundColor: _circulaPrimary,
            foregroundColor: Colors.white,
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
            textStyle: const TextStyle(fontWeight: FontWeight.w700),
            shape: const StadiumBorder(),
          ),
        ),
        outlinedButtonTheme: OutlinedButtonThemeData(
          style: OutlinedButton.styleFrom(
            foregroundColor: _circulaDeep,
            side: const BorderSide(color: Color(0xffbce8d9)),
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
            textStyle: const TextStyle(fontWeight: FontWeight.w700),
            shape: const StadiumBorder(),
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          contentPadding:
              const EdgeInsets.symmetric(horizontal: 15, vertical: 13),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xffcadbd4)),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xffcadbd4)),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: _circulaMintDark, width: 1.5),
          ),
          labelStyle: const TextStyle(color: _circulaMuted),
        ),
        navigationBarTheme: NavigationBarThemeData(
          indicatorColor: _circulaMint.withValues(alpha: 0.2),
          backgroundColor: Colors.white,
          labelTextStyle: WidgetStateProperty.resolveWith(
            (states) => TextStyle(
              color: states.contains(WidgetState.selected)
                  ? _circulaMintDark
                  : const Color(0xff526762),
              fontFamily: 'DM Sans',
              fontWeight: states.contains(WidgetState.selected)
                  ? FontWeight.w700
                  : FontWeight.w500,
            ),
          ),
        ),
        useMaterial3: true,
      ),
      home: const HomePage(),
    );
  }
}

class ApiClient {
  ApiClient({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;
  final String _base = _normalizedApiBase(_apiBase);
  final String _chatBase =
      _normalizedApiBase(_chatApiBase.isEmpty ? _apiBase : _chatApiBase);
  Future<List<Map<String, dynamic>>>? _municipalityRequest;

  Future<Map<String, dynamic>> get(String path,
      {Map<String, String>? query, String? token}) async {
    final uri = Uri.parse('$_base$path').replace(queryParameters: query);
    final response = await _client.get(uri, headers: {
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    }).timeout(const Duration(seconds: 15));
    return _decode(response);
  }

  Future<Uint8List> getBytes(String path, {String? token}) async {
    final response = await _client.get(Uri.parse('$_base$path'), headers: {
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    }).timeout(const Duration(seconds: 30));
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException(response.statusCode, 'No se pudo cargar la imagen.');
    }
    return response.bodyBytes;
  }

  Future<Uint8List> downloadChatFile(String token, String fileId) async {
    final response = await _client.get(
      Uri.parse('$_chatBase/archivo/${Uri.encodeComponent(fileId)}'),
      headers: {'Authorization': 'Bearer $token'},
    ).timeout(const Duration(seconds: 30));
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final decoded = jsonDecode(utf8.decode(response.bodyBytes));
      final message = decoded is Map<String, dynamic>
          ? decoded['error'] as String? ?? 'No se pudo descargar el archivo.'
          : 'No se pudo descargar el archivo.';
      throw ApiException(response.statusCode, message);
    }
    return response.bodyBytes;
  }

  Future<Map<String, dynamic>> getStoreCatalog({
    String city = '',
    String municipalityCode = '',
    String type = '',
    String zone = '',
  }) async {
    final query = <String, String>{
      if (city.trim().isNotEmpty) 'ciudad': city.trim(),
      if (municipalityCode.trim().isNotEmpty)
        'codigo_municipio': municipalityCode.trim(),
      if (type.trim().isNotEmpty) 'tipo': type.trim(),
      if (zone.trim().isNotEmpty) 'zona': zone.trim(),
    };
    final uri = Uri.parse('$_chatBase/tiendas').replace(
      queryParameters: query.isEmpty ? null : query,
    );
    final response =
        await _client.get(uri).timeout(const Duration(seconds: 20));
    return _decode(response);
  }

  Future<List<Map<String, dynamic>>> getMunicipalities() async {
    final request = _municipalityRequest ??= _loadMunicipalities();
    try {
      return await request;
    } catch (_) {
      if (identical(_municipalityRequest, request)) {
        _municipalityRequest = null;
      }
      rethrow;
    }
  }

  Future<List<Map<String, dynamic>>> _loadMunicipalities() async {
    final response = await _client
        .get(Uri.parse('$_chatBase/ubicaciones/municipios?limite=2000'))
        .timeout(const Duration(seconds: 20));
    final data = _decode(response);
    final items = data['items'];
    if (items is! List) {
      throw const FormatException(
          'Respuesta inválida del listado de municipios.');
    }
    final municipalities =
        items.whereType<Map<String, dynamic>>().toList(growable: false);
    if (municipalities.isEmpty) {
      throw const FormatException(
          'El servidor no entregó municipios DIVIPOLA.');
    }
    return municipalities;
  }

  Future<Map<String, dynamic>> getRestaurantCatalog({
    String city = '',
    String municipalityCode = '',
    String query = '',
    String category = '',
    String zone = '',
  }) async {
    final params = <String, String>{
      if (city.trim().isNotEmpty) 'ciudad': city.trim(),
      if (municipalityCode.trim().isNotEmpty)
        'codigo_municipio': municipalityCode.trim(),
      if (query.trim().isNotEmpty) 'busqueda': query.trim(),
      if (category.trim().isNotEmpty) 'categoria': category.trim(),
      if (zone.trim().isNotEmpty) 'zona': zone.trim(),
    };
    final results = await Future.wait([
      get('/restaurantes', query: params),
      get('/restaurantes/categorias'),
    ]);
    return {
      ...results[0],
      'categories': results[1]['items'] as List<dynamic>? ?? const [],
    };
  }

  Future<Map<String, dynamic>> getPublicationCatalog({String city = ''}) async {
    final query = <String, String>{
      'limite': '200',
      if (city.trim().isNotEmpty) 'ciudad': city.trim(),
    };
    final uri = Uri.parse('$_chatBase/publicaciones').replace(
      queryParameters: query,
    );
    final response = await _client.get(uri).timeout(const Duration(seconds: 20));
    return _decode(response);
  }

  String storeProductPhotoUrl(int productId) =>
      '$_chatBase/tiendas/productos/$productId/foto';

  String publicationImageUrl(int publicationId, [int number = 1]) =>
      '$_chatBase/publicaciones/$publicationId/imagen/$number';

  String chatAssetUrl(String path) {
    final uri = Uri.tryParse(path);
    if (uri != null && uri.hasScheme) return uri.toString();
    return Uri.parse('$_chatBase/').resolve(path).toString();
  }

  Future<Map<String, dynamic>> post(String path, Map<String, Object?> body,
      {String? token}) async {
    final response = await _client
        .post(
          Uri.parse('$_base$path'),
          headers: {
            'Content-Type': 'application/json',
            if (token != null && token.isNotEmpty)
              'Authorization': 'Bearer $token',
          },
          body: jsonEncode(body),
        )
        .timeout(const Duration(seconds: 30));
    return _decode(response);
  }

  Future<List<Map<String, dynamic>>> getCategories() async {
    final result = await get('/categorias');
    final raw = result['items'];
    if (raw is! List) return const [];
    return raw.whereType<Map<String, dynamic>>().toList(growable: false);
  }

  Future<List<Map<String, dynamic>>> getRestaurantCategories() async {
    final result = await get('/restaurantes/categorias');
    final raw = result['items'];
    if (raw is! List) return const [];
    return raw.whereType<Map<String, dynamic>>().toList(growable: false);
  }

  Future<List<Map<String, dynamic>>> getMyRequests(String token) async {
    final result =
        await get('/solicitudes', query: {'limite': '50'}, token: token);
    final raw = result['items'];
    if (raw is! List) return const [];
    return raw.whereType<Map<String, dynamic>>().toList(growable: false);
  }

  Future<Map<String, dynamic>> registerRestaurant({
    required String token,
    required Map<String, Object?> fields,
    required Uint8List logoBytes,
    required String logoMime,
    required Uint8List documentBytes,
    required String documentMime,
  }) =>
      post(
          '/restaurantes',
          {
            ...fields,
            'logo': {'mime': logoMime, 'b64': base64Encode(logoBytes)},
            'documento': {
              'mime': documentMime,
              'b64': base64Encode(documentBytes)
            },
          },
          token: token);

  Future<Map<String, dynamic>> register({
    required String code,
    required String password,
    required String confirmation,
    required XFile frontDocument,
    required XFile backDocument,
    required String securityQuestion,
    required String securityAnswer,
  }) =>
      _sendDocuments(
        '/app/register',
        {
          'codigo': code,
          'contrasena': password,
          'confirmacion': confirmation,
          'pregunta_seguridad': securityQuestion,
          'respuesta_seguridad': securityAnswer,
        },
        frontDocument,
        backDocument,
      );

  Future<Map<String, dynamic>> signup({
    required String code,
    required String name,
    required String email,
    required String phone,
    required String municipalityCode,
    required String birthDate,
    required String password,
    required String confirmation,
    String referralCode = '',
    required XFile frontDocument,
    required XFile backDocument,
    required String securityQuestion,
    required String securityAnswer,
  }) =>
      _sendDocuments(
        '/app/signup',
        {
          'codigo': code,
          'nombre': name,
          'correo': email,
          'telefono': phone,
          'codigo_municipio': municipalityCode,
          'fecha_nacimiento': birthDate,
          'contrasena': password,
          'confirmacion': confirmation,
          'confirma_mayoria_edad': 'true',
          'acepta_terminos': 'true',
          'autoriza_datos': 'true',
          'pregunta_seguridad': securityQuestion,
          'respuesta_seguridad': securityAnswer,
          if (referralCode.isNotEmpty) 'ref': referralCode,
        },
        frontDocument,
        backDocument,
      );

  Future<void> requestPasswordReset(String email) async {
    final response = await _client
        .post(Uri.parse('$_base/recuperar/solicitar'),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'correo': email}))
        .timeout(const Duration(seconds: 30));
    if (response.statusCode >= 400) {
      String m = 'No se pudo enviar la solicitud.';
      try {
        m = (jsonDecode(response.body)['error'] ?? m).toString();
      } catch (_) {}
      throw ApiException(response.statusCode, m);
    }
  }

  Future<Map<String, dynamic>> _sendDocuments(
    String path,
    Map<String, String> fields,
    XFile frontDocument,
    XFile backDocument,
  ) async {
    final request = http.MultipartRequest(
      'POST',
      Uri.parse('$_base$path'),
    )..fields.addAll(fields);
    for (final entry in [
      ('documento_frontal', frontDocument),
      ('documento_posterior', backDocument),
    ]) {
      final bytes = await entry.$2.readAsBytes();
      request.files.add(
        http.MultipartFile.fromBytes(
          entry.$1,
          bytes,
          filename: entry.$2.name,
        ),
      );
    }
    final streamed = await _client.send(request).timeout(
          const Duration(seconds: 45),
        );
    return _decode(
      http.Response.bytes(
        await streamed.stream.toBytes(),
        streamed.statusCode,
        headers: streamed.headers,
      ),
    );
  }

  Future<Map<String, dynamic>> login(String code, String password) =>
      post('/app/login', {'codigo': code, 'contrasena': password});

  Future<Map<String, dynamic>> me(String token) async {
    final response = await _client.get(
      Uri.parse('$_base/app/me'),
      headers: {'Authorization': 'Bearer $token'},
    ).timeout(const Duration(seconds: 15));
    return _decode(response);
  }

  Future<void> logout(String token) async {
    final response = await _client.post(
      Uri.parse('$_base/app/logout'),
      headers: {'Authorization': 'Bearer $token'},
    ).timeout(const Duration(seconds: 15));
    _decode(response);
  }

  Future<Map<String, dynamic>> createChatSession({String? accountToken}) async {
    final response = await _client
        .post(
          Uri.parse('$_chatBase/sesion'),
          headers: {
            'Content-Type': 'application/json',
            if (accountToken != null && accountToken.isNotEmpty)
              'Authorization': 'Bearer $accountToken',
          },
          body: jsonEncode(const {'dispositivo': 'Flutter'}),
        )
        .timeout(const Duration(seconds: 15));
    return _decode(response);
  }

  Future<String?> authenticatedAccountCode(String token) async {
    final response = await _client.get(
      Uri.parse('$_base/app/me'),
      headers: {'Authorization': 'Bearer $token'},
    ).timeout(const Duration(seconds: 15));
    final result = _decode(response);
    final user = result['user'];
    if (user is Map<String, dynamic>) {
      return user['codigo'] as String?;
    }
    return result['codigo'] as String?;
  }

  Future<Map<String, dynamic>> sendChatEntry(
    String token,
    String type,
    String value,
  ) async {
    final response = await _client
        .post(
          Uri.parse('$_chatBase/mensaje'),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer $token',
          },
          body: jsonEncode({'tipo': type, 'valor': value}),
        )
        .timeout(const Duration(seconds: 65));
    return _decode(response);
  }

  Future<Map<String, dynamic>> sendChatLocation(
    String token,
    double latitude,
    double longitude,
  ) async {
    final response = await _client
        .post(
          Uri.parse('$_chatBase/mensaje'),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer $token',
          },
          body: jsonEncode({
            'tipo': 'ubicacion',
            'ubicacion': {'latitud': latitude, 'longitud': longitude},
          }),
        )
        .timeout(const Duration(seconds: 65));
    return _decode(response);
  }

  Future<Map<String, dynamic>> sendChatFile(
    String token,
    String type,
    String filename,
    String mime,
    Uint8List bytes, [
    String caption = '',
  ]) async {
    if (bytes.length > 10 * 1024 * 1024) {
      throw const FormatException('El archivo supera el límite de 10 MB.');
    }
    final response = await _client
        .post(
          Uri.parse('$_chatBase/mensaje'),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer $token',
          },
          body: jsonEncode({
            'tipo': type,
            'valor': caption,
            'archivo': {
              'nombre': filename,
              'mime': mime,
              'b64': base64Encode(bytes),
            },
          }),
        )
        .timeout(const Duration(seconds: 65));
    return _decode(response);
  }

  Future<Map<String, dynamic>> getChatEvents(String token, int afterId) async {
    final response = await _client.get(
      Uri.parse('$_chatBase/mensajes').replace(
        queryParameters: {'desde': '$afterId'},
      ),
      headers: {'Authorization': 'Bearer $token'},
    ).timeout(const Duration(seconds: 15));
    return _decode(response);
  }

  Map<String, dynamic> _decode(http.Response response) {
    final decoded = jsonDecode(utf8.decode(response.bodyBytes));
    if (decoded is! Map<String, dynamic>) {
      throw const FormatException('Respuesta no válida del servidor.');
    }
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final error = decoded['error'] ?? decoded['message'] ?? decoded['state'];
      throw ApiException(
        response.statusCode,
        error is String ? error : 'Error ${response.statusCode}',
        state: decoded['state'] as String?,
      );
    }
    return decoded;
  }
}

class ApiException implements Exception {
  const ApiException(this.statusCode, this.message, {this.state});

  final int statusCode;
  final String message;
  final String? state;

  @override
  String toString() => 'ApiException($statusCode): $message';
}

class MunicipalityAutocomplete extends StatefulWidget {
  const MunicipalityAutocomplete({
    required this.api,
    required this.label,
    required this.onChanged,
    super.key,
  });

  final ApiClient api;
  final String label;
  final ValueChanged<Map<String, dynamic>?> onChanged;

  @override
  State<MunicipalityAutocomplete> createState() =>
      _MunicipalityAutocompleteState();
}

class _MunicipalityAutocompleteState extends State<MunicipalityAutocomplete> {
  Map<String, dynamic>? _selectedMunicipality;
  late Future<List<Map<String, dynamic>>> _municipalities;

  @override
  void initState() {
    super.initState();
    _municipalities = widget.api.getMunicipalities();
  }

  void _retryMunicipalities() {
    setState(() {
      _municipalities = widget.api.getMunicipalities();
    });
  }

  String _normalize(String value) => value
      .toLowerCase()
      .replaceAll(RegExp('[áàä]'), 'a')
      .replaceAll(RegExp('[éèë]'), 'e')
      .replaceAll(RegExp('[íìï]'), 'i')
      .replaceAll(RegExp('[óòö]'), 'o')
      .replaceAll(RegExp('[úùü]'), 'u')
      .replaceAll('ñ', 'n')
      .trim();

  @override
  Widget build(BuildContext context) =>
      FutureBuilder<List<Map<String, dynamic>>>(
        future: _municipalities,
        builder: (context, snapshot) {
          if (snapshot.hasError) {
            return Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'No se pudo cargar el listado oficial de municipios. '
                  'Revisa la conexión e inténtalo de nuevo.',
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
                TextButton.icon(
                  onPressed: _retryMunicipalities,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Reintentar'),
                ),
              ],
            );
          }
          if (!snapshot.hasData) {
            return const LinearProgressIndicator();
          }
          final municipalities = snapshot.data!;
          return Autocomplete<Map<String, dynamic>>(
            displayStringForOption: (municipality) =>
                municipality['etiqueta'] as String,
            optionsBuilder: (value) {
              final query = _normalize(value.text);
              if (query.length < 2) {
                return const Iterable<Map<String, dynamic>>.empty();
              }
              return municipalities.where((municipality) {
                final label = _normalize(municipality['etiqueta'] as String);
                final name = _normalize(municipality['municipio'] as String);
                final department =
                    _normalize(municipality['departamento'] as String);
                return label.contains(query) ||
                    name.contains(query) ||
                    department.contains(query);
              }).take(20);
            },
            onSelected: (municipality) {
              _selectedMunicipality = municipality;
              widget.onChanged(municipality);
            },
            optionsViewBuilder: (context, onSelected, options) => Align(
              alignment: Alignment.topLeft,
              child: Material(
                elevation: 4,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 240),
                  child: ListView(
                    padding: EdgeInsets.zero,
                    shrinkWrap: true,
                    children: options
                        .map((municipality) => ListTile(
                              title: Text(municipality['etiqueta'] as String),
                              onTap: () => onSelected(municipality),
                            ))
                        .toList(),
                  ),
                ),
              ),
            ),
            fieldViewBuilder:
                (context, controller, focusNode, onFieldSubmitted) => TextField(
              controller: controller,
              focusNode: focusNode,
              textInputAction: TextInputAction.search,
              onChanged: (value) {
                if (_selectedMunicipality?['etiqueta'] == value.trim()) return;
                _selectedMunicipality = null;
                widget.onChanged(null);
              },
              onSubmitted: (_) => onFieldSubmitted(),
              decoration: InputDecoration(
                labelText: widget.label,
                helperText: 'Escribe al menos 2 letras y elige un resultado.',
                prefixIcon: const Icon(Icons.location_city),
                border: const OutlineInputBorder(),
              ),
            ),
          );
        },
      );
}

abstract interface class AuthTokenStore {
  Future<String?> read();
  Future<void> write(String token);
  Future<void> delete();
}

class SecureAuthTokenStore implements AuthTokenStore {
  const SecureAuthTokenStore();

  static const _storage = FlutterSecureStorage();
  static const _key = 'circula_app_access_token';

  @override
  Future<String?> read() => _storage.read(key: _key);

  @override
  Future<void> write(String token) => _storage.write(key: _key, value: token);

  @override
  Future<void> delete() => _storage.delete(key: _key);
}

class SecureChatTokenStore implements AuthTokenStore {
  const SecureChatTokenStore();

  static const _storage = FlutterSecureStorage();
  static const _key = 'circula_chat_session_token';

  @override
  Future<String?> read() => _storage.read(key: _key);

  @override
  Future<void> write(String token) => _storage.write(key: _key, value: token);

  @override
  Future<void> delete() => _storage.delete(key: _key);
}

abstract interface class ChatBindingStore {
  Future<String?> read();
  Future<void> write(String accountCode);
  Future<void> delete();
}

class SecureChatBindingStore implements ChatBindingStore {
  const SecureChatBindingStore();

  static const _storage = FlutterSecureStorage();
  static const _key = 'circula_chat_account_code';

  @override
  Future<String?> read() => _storage.read(key: _key);

  @override
  Future<void> write(String accountCode) =>
      _storage.write(key: _key, value: accountCode);

  @override
  Future<void> delete() => _storage.delete(key: _key);
}

class Restaurant {
  const Restaurant({
    required this.id,
    required this.name,
    required this.city,
    required this.category,
    required this.categorySlug,
    this.logoUrl = '',
    this.description = '',
    this.zone = '',
    this.hours = '',
    this.delivery = '',
  });

  final int id;
  final String name;
  final String city;
  final String category;
  final String categorySlug;
  final String logoUrl;
  final String description;
  final String zone;
  final String hours;
  final String delivery;

  factory Restaurant.fromJson(Map<String, dynamic> json) {
    final rawCategory = json['categoria'] ?? json['category'];
    final category =
        rawCategory is Map<String, dynamic> ? rawCategory : <String, dynamic>{};
    final rawId = json['id'];
    final id = rawId is int ? rawId : int.tryParse('$rawId');
    if (id == null) {
      throw const FormatException('El restaurante no tiene un ID válido.');
    }
    final categoryName = category['nombre'] ??
        (json['category'] is String ? json['category'] : null);
    final categorySlug =
        category['slug'] ?? json['categoria_slug'] ?? json['category_slug'];
    return Restaurant(
      id: id,
      name:
          json['nombre'] as String? ?? json['name'] as String? ?? 'Restaurante',
      city: json['ciudad'] as String? ?? json['city'] as String? ?? '',
      category: categoryName is String ? categoryName : '',
      categorySlug: categorySlug is String ? categorySlug : '',
      logoUrl: json['logo_url'] as String? ?? json['logoUrl'] as String? ?? '',
      description: json['descripcion'] as String? ??
          json['description'] as String? ??
          '',
      zone: json['zona'] as String? ?? json['zone'] as String? ?? '',
      hours: json['horario'] as String? ?? json['hours'] as String? ?? '',
      delivery: json['modalidad_entrega'] as String? ??
          json['delivery'] as String? ??
          '',
    );
  }
}

class AuthPage extends StatefulWidget {
  const AuthPage({
    required this.api,
    this.tokenStore = const SecureAuthTokenStore(),
    this.pickImage,
    this.onDeleteAccount,
    this.onAssistant,
    super.key,
  });

  final ApiClient api;
  final AuthTokenStore tokenStore;
  final Future<XFile?> Function()? pickImage;
  final VoidCallback? onDeleteAccount;
  final void Function(String mensaje)? onAssistant;

  @override
  State<AuthPage> createState() => _AuthPageState();
}

class _AuthPageState extends State<AuthPage> {
  final _picker = ImagePicker();
  final _code = TextEditingController(text: 'CIRC-');
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _referral = TextEditingController();
  bool _invitedByAmbassador = false;
  bool _showPassword = false;
  String _securityQuestion = '';
  final TextEditingController _securityAnswer = TextEditingController();
  static const Map<String, String> _securityQuestions = {
    '1': '¿Cómo se llamaba tu primera mascota?',
    '2': '¿En qué ciudad o pueblo nació tu mamá?',
    '3': '¿Cómo se llamaba tu escuela o colegio de primaria?',
    '4': '¿Cuál era el apodo que te decían de niño/a?',
    '5': '¿Cuál fue tu primer trabajo?',
    '6': '¿Cómo se llama tu mejor amigo/a de la infancia?',
    '7': '¿Cuál es tu comida favorita de cuando eras niño/a?',
    '8': '¿En qué calle o barrio viviste de pequeño/a?',
  };
  final _password = TextEditingController();
  final _confirmation = TextEditingController();
  XFile? _frontDocument;
  XFile? _backDocument;
  DateTime? _birthDate;
  Map<String, dynamic>? _selectedMunicipality;
  Map<String, dynamic>? _user;
  String? _token;
  List<Map<String, dynamic>> _myRequests = const [];
  String? _message;
  String? _state;
  String _mode = 'login';
  bool _confirmsAdult = false;
  bool _acceptsTerms = false;
  bool _authorizesData = false;
  bool _busy = true;

  bool get _isSignup => _mode == 'signup';
  bool get _isLink => _mode == 'link';

  @override
  void initState() {
    super.initState();
    _restoreSession();
  }

  @override
  void dispose() {
    _code.dispose();
    _name.dispose();
    _email.dispose();
    _phone.dispose();
    _referral.dispose();
    _password.dispose();
    _confirmation.dispose();
    _securityAnswer.dispose();
    super.dispose();
  }

  Future<void> _restoreSession() async {
    try {
      final token = await widget.tokenStore.read();
      if (token == null) {
        if (mounted) setState(() => _busy = false);
        return;
      }
      final user = await widget.api.me(token);
      if (!mounted) return;
      setState(() {
        _token = token;
        _user = user;
        _state = 'approved';
        _busy = false;
      });
      _refreshMyRequests(token);
    } on ApiException catch (error) {
      if (error.statusCode == 401 || error.statusCode == 403) {
        await widget.tokenStore.delete();
      }
      if (!mounted) return;
      setState(() {
        _message = 'No se pudo recuperar la sesión. Vuelve a ingresar.';
        _busy = false;
      });
    } on PlatformException {
      if (!mounted) return;
      setState(() {
        _message =
            'El almacenamiento seguro no está disponible en este dispositivo.';
        _busy = false;
      });
    } on Exception {
      if (!mounted) return;
      setState(() {
        _message = 'No se pudo conectar para recuperar la sesión.';
        _busy = false;
      });
    }
  }

  Future<void> _chooseDocument(bool front) async {
    try {
      final image = widget.pickImage != null
          ? await widget.pickImage!()
          : await _picker.pickImage(
              source: ImageSource.gallery,
              imageQuality: 90,
              maxWidth: 2400,
              maxHeight: 3200,
            );
      if (!mounted || image == null) return;
      setState(() {
        if (front) {
          _frontDocument = image;
        } else {
          _backDocument = image;
        }
        _message = null;
      });
    } on PlatformException {
      if (!mounted) return;
      setState(() => _message = 'No se pudo abrir la galería de imágenes.');
    } on Exception {
      if (!mounted) return;
      setState(() => _message = 'No se pudo abrir la galería de imágenes.');
    }
  }

  Future<void> _chooseBirthDate() async {
    final today = DateTime.now();
    final lastAllowedDate = DateTime(today.year - 18, today.month, today.day);
    final initialDate = DateTime(today.year - 25, today.month, today.day);
    final selected = await showDatePicker(
      context: context,
      initialDate: initialDate,
      firstDate: DateTime(1900, 1, 1),
      lastDate: lastAllowedDate,
      helpText: 'Selecciona tu fecha de nacimiento',
      confirmText: 'Usar esta fecha',
      cancelText: 'Cancelar',
    );
    if (!mounted || selected == null) return;
    setState(() {
      _birthDate = selected;
      _message = null;
    });
  }

  String _isoBirthDate(DateTime value) =>
      '${value.year.toString().padLeft(4, '0')}-'
      '${value.month.toString().padLeft(2, '0')}-'
      '${value.day.toString().padLeft(2, '0')}';

  String _displayBirthDate(DateTime value) =>
      '${value.day.toString().padLeft(2, '0')}/'
      '${value.month.toString().padLeft(2, '0')}/'
      '${value.year.toString().padLeft(4, '0')}';

  Future<void> _showTerms() async {
    try {
      final response = await widget.api.get('/app/terms');
      if (!mounted) return;
      final terms = response['text'] as String? ?? '';
      showDialog<void>(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('Términos y condiciones'),
          content: SingleChildScrollView(child: Text(terms)),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('Cerrar'),
            ),
          ],
        ),
      );
    } on Exception {
      if (!mounted) return;
      setState(() => _message = 'No se pudieron cargar los términos.');
    }
  }

  Future<void> _forgotPassword() async {
    final controller = TextEditingController();
    final email = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Recuperar contraseña'),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          const Text(
              'Escribe el correo con el que te registraste. Te enviaremos un enlace para crear una contraseña nueva.'),
          const SizedBox(height: 12),
          TextField(
            controller: controller,
            keyboardType: TextInputType.emailAddress,
            decoration: const InputDecoration(
                labelText: 'Correo electrónico', border: OutlineInputBorder()),
          ),
        ]),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('Cancelar')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, controller.text.trim()),
              child: const Text('Enviar enlace')),
        ],
      ),
    );
    if (email == null || email.isEmpty) return;
    try {
      await widget.api.requestPasswordReset(email);
      if (!mounted) return;
      setState(() => _message =
          'Si el correo está registrado, te enviamos un enlace (vale 30 minutos). Revisa también el spam.');
    } on Exception {
      if (!mounted) return;
      setState(() => _message = 'No se pudo enviar la solicitud. Intenta de nuevo.');
    }
  }

  Future<void> _submit() async {
    var code = _code.text.trim().toUpperCase();
    if (code == 'CIRC-') code = ''; // solo el prefijo = vacío
    final password = _password.text;
    if ((!_isSignup || code.isNotEmpty) &&
        !RegExp(r'^CIRC-\d{4,}$').hasMatch(code)) {
      setState(() =>
          _message = 'Escribe tu código completo, por ejemplo CIRC-10010.');
      return;
    }
    if (password.length < 12) {
      setState(
          () => _message = 'La contraseña debe tener al menos 12 caracteres.');
      return;
    }
    if (_isSignup || _isLink) {
      if (password != _confirmation.text) {
        setState(() => _message = 'Las dos contraseñas no coinciden.');
        return;
      }
    }
    if (_isSignup) {
      if (_invitedByAmbassador && _referral.text.trim().length < 6) {
        setState(() => _message = 'Escribe el código de tu Embajador (EMB-XXXXXX) o elige NO.');
        return;
      }
      if (_name.text.trim().length < 2 ||
          !RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(_email.text.trim()) ||
          _phone.text.replaceAll(RegExp(r'\D'), '').length < 7) {
        setState(
            () => _message = 'Revisa tu nombre, correo y número de celular.');
        return;
      }
      if (_selectedMunicipality == null) {
        setState(
            () => _message = 'Selecciona un municipio del listado oficial.');
        return;
      }
      if (_birthDate == null) {
        setState(() => _message = 'Selecciona tu fecha de nacimiento.');
        return;
      }
      if (!_confirmsAdult) {
        setState(() => _message = 'Confirma que eres mayor de 18 años.');
        return;
      }
      if (!_acceptsTerms || !_authorizesData) {
        setState(() => _message =
            'Acepta los términos y el tratamiento de datos para continuar.');
        return;
      }
    }
    if ((_isSignup || _isLink) &&
        (_securityQuestion.isEmpty || _securityAnswer.text.trim().length < 3)) {
      setState(() => _message =
          'Elige una pregunta de seguridad y escribe tu respuesta (mínimo 3 letras). La usarás si olvidas tu contraseña.');
      return;
    }
    if ((_isSignup || _isLink) &&
        (_frontDocument == null || _backDocument == null)) {
      setState(() =>
          _message = 'Selecciona la cara frontal y posterior de tu documento.');
      return;
    }
    setState(() {
      _busy = true;
      _message = null;
      _state = null;
    });
    try {
      if (_isSignup) {
        final response = await widget.api.signup(
          code: code,
          name: _name.text.trim(),
          email: _email.text.trim(),
          phone: _phone.text.trim(),
          municipalityCode: _selectedMunicipality!['codigo'] as String,
          birthDate: _isoBirthDate(_birthDate!),
          password: password,
          confirmation: _confirmation.text,
          referralCode:
              _invitedByAmbassador ? _referral.text.trim().toUpperCase() : '',
          frontDocument: _frontDocument!,
          backDocument: _backDocument!,
          securityQuestion: _securityQuestion,
          securityAnswer: _securityAnswer.text.trim(),
        );
        final generatedCode = response['codigo'] as String? ?? '';
        if (!mounted) return;
        setState(() {
          _state = 'pending';
          _message = 'Solicitud enviada. Tu código CIRCULA es $generatedCode. '
              'Guárdalo: podrás usarlo para entrar cuando el equipo apruebe tu registro.';
          _busy = false;
        });
      } else if (_isLink) {
        await widget.api.register(
          code: code,
          password: password,
          confirmation: _confirmation.text,
          frontDocument: _frontDocument!,
          backDocument: _backDocument!,
          securityQuestion: _securityQuestion,
          securityAnswer: _securityAnswer.text.trim(),
        );
        if (!mounted) return;
        setState(() {
          _state = 'pending';
          _message = 'Listo. El equipo revisará tu solicitud. '
              'Tu cuenta CIRCULA existente no cambia.';
          _busy = false;
        });
      } else {
        final response = await widget.api.login(code, password);
        final state = response['state'] as String? ?? '';
        if (state == 'pending') {
          setState(() {
            _state = state;
            _message = 'Tu identidad todavía está en revisión.';
            _busy = false;
          });
          return;
        }
        if (state == 'bot_verification_pending') {
          setState(() {
            _state = state;
            _message = 'El vínculo de la app está aprobado, pero primero '
                'deben aprobar tu cuenta CIRCULA en el bot.';
            _busy = false;
          });
          return;
        }
        final token = response['access_token'] as String?;
        if (token == null || token.isEmpty) {
          throw const FormatException(
              'La respuesta no contiene una sesión válida.');
        }
        await widget.tokenStore.write(token);
        if (!mounted) return;
        setState(() {
          _token = token;
          _user = response['user'] as Map<String, dynamic>?;
          _state = 'approved';
          _message = null;
          _busy = false;
        });
        _refreshMyRequests(token);
      }
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _state = error.state;
        _message = _friendlyError(error);
        _busy = false;
      });
    } on TimeoutException {
      if (!mounted) return;
      setState(() {
        _message = 'El servidor tardó demasiado. Inténtalo otra vez.';
        _busy = false;
      });
    } on http.ClientException {
      if (!mounted) return;
      setState(() {
        _message = 'No se pudo conectar con el servidor.';
        _busy = false;
      });
    } on FormatException {
      if (!mounted) return;
      setState(() {
        _message = 'El servidor respondió con información no válida.';
        _busy = false;
      });
    } on PlatformException {
      if (!mounted) return;
      setState(() {
        _message =
            'El almacenamiento seguro no está disponible en este dispositivo.';
        _busy = false;
      });
    } on Exception {
      if (!mounted) return;
      setState(() {
        _message =
            'No se pudo completar la solicitud. Revisa los datos e inténtalo otra vez.';
        _busy = false;
      });
    }
  }

  String _friendlyError(ApiException error) {
    if (error.state == 'bot_verification_pending') {
      return 'Tu cuenta del bot todavía debe ser aprobada por CIRCULA.';
    }
    switch (error.message) {
      case 'codigo_invalido':
      case 'not_found':
        return 'No encontramos ese código. Revísalo e inténtalo de nuevo.';
      case 'contrasena_minimo_12':
        return 'La contraseña debe tener al menos 12 caracteres.';
      case 'contrasenas_no_coinciden':
        return 'Las dos contraseñas no coinciden.';
      case 'missing_document':
        return 'Selecciona las dos caras de tu documento.';
      case 'invalid_document_type':
        return 'Usa una imagen JPG o PNG clara.';
      case 'invalid_document_size':
        return 'Cada imagen debe pesar menos de 5 MB.';
      case 'fecha_invalida_o_menor_de_edad':
        return 'Debes tener al menos 18 años. Revisa la fecha de nacimiento.';
      case 'debe_confirmar_mayoria_de_edad':
        return 'Confirma que eres mayor de 18 años.';
      case 'debe_aceptar_terminos':
        return 'Debes aceptar los términos de CIRCULA para continuar.';
      case 'debe_autorizar_tratamiento_datos':
        return 'Debes autorizar la verificación y tratamiento de datos.';
      case 'correo_invalido':
      case 'telefono_invalido':
      case 'nombre_invalido':
        return 'Revisa tu nombre y tus datos de contacto.';
      case 'municipio_invalido':
        return 'Selecciona un municipio válido del listado oficial de Colombia.';
      case 'codigo_embajador_invalido':
        return 'El código de Embajador no es válido. Corrígelo o elige NO para continuar.';
      case 'registro_no_disponible':
        return 'No se pudo completar el registro con esos datos. Contacta a CIRCULA.';
      case 'solicitud_pendiente':
      case 'pending':
        return 'Ya tienes una solicitud en revisión.';
      case 'cuenta_ya_vinculada':
        return 'Esta cuenta ya está vinculada a la app.';
      case 'demasiados_intentos':
        return 'Hubo varios intentos. Espera 15 minutos y vuelve a probar.';
      default:
        if (error.statusCode == 401) {
          return 'El código o la contraseña no son correctos.';
        }
        if (error.statusCode == 403) {
          return 'La solicitud no está aprobada para iniciar sesión.';
        }
        return 'No se pudo completar la solicitud (${error.statusCode}).';
    }
  }

  Future<void> _refreshMyRequests(String token) async {
    try {
      final items = await widget.api.getMyRequests(token);
      if (mounted && _token == token) setState(() => _myRequests = items);
    } on Exception {
      // A falla del historial no debe impedir el acceso a la cuenta.
    }
  }

  Future<void> _logout() async {
    final token = _token;
    if (token == null) return;
    setState(() {
      _busy = true;
      _message = null;
    });
    try {
      await widget.api.logout(token);
      await widget.tokenStore.delete();
      if (!mounted) return;
      setState(() {
        _token = null;
        _user = null;
        _myRequests = const [];
        _state = null;
        _busy = false;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _message = _friendlyError(error);
        _busy = false;
      });
    } on TimeoutException {
      if (!mounted) return;
      setState(() {
        _message = 'El servidor tardó demasiado para cerrar la sesión.';
        _busy = false;
      });
    } on http.ClientException {
      if (!mounted) return;
      setState(() {
        _message = 'No se pudo conectar para cerrar la sesión.';
        _busy = false;
      });
    } on PlatformException {
      if (!mounted) return;
      setState(() {
        _message =
            'El almacenamiento seguro no está disponible en este dispositivo.';
        _busy = false;
      });
    } on Exception {
      if (!mounted) return;
      setState(() {
        _message =
            'No se pudo cerrar la sesión en el servidor. Inténtalo otra vez.';
        _busy = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_busy && _user == null && _state == null) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_user != null && _token != null) {
      return _buildSignedIn();
    }
    return _buildForm();
  }

  Widget _buildSignedIn() => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const MiSesionHeader(),
          const Icon(Icons.verified_user_outlined,
              size: 56, color: _circulaMintDark),
          const SizedBox(height: 12),
          Text(
            'Hola, ${_user?['nombre'] ?? 'usuario'}',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const SizedBox(height: 8),
          Center(child: Text('Código: ${_user?['codigo'] ?? ''}')),
          Center(child: Text('Plan: ${_user?['plan'] ?? 'Gratis'}')),
          const SizedBox(height: 20),
          const Text(
            'Tu acceso móvil está activo. Tus datos y tu plan siguen ligados '
            'a la cuenta existente de CIRCULA.',
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 12),
          if (_token != null)
            FichaPlanCard(get: (path) => widget.api.get(path, token: _token)),
          if (_token != null)
            EmbajadorCard(
              get: (path) => widget.api.get(path, token: _token),
              post: (path, body) => widget.api.post(path, body, token: _token),
            ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: Text('Mis solicitudes',
                    style: Theme.of(context).textTheme.titleMedium),
              ),
              IconButton(
                tooltip: 'Actualizar',
                onPressed:
                    _token == null ? null : () => _refreshMyRequests(_token!),
                icon: const Icon(Icons.refresh),
              ),
            ],
          ),
          if (_myRequests.isEmpty)
            const Text('Todavía no tienes solicitudes registradas.')
          else
            for (final request in _myRequests)
              Card(
                child: ListTile(
                  leading: const Icon(Icons.receipt_long_outlined),
                  title: Text(
                      '#${request['id']} · ${request['operacion_tipo'] ?? 'Solicitud'}'),
                  subtitle: Text(
                      '${request['estado'] ?? 'En proceso'} · ${request['fecha'] ?? ''} · ${request['canal_origen'] ?? 'CIRCULA'}'),
                ),
              ),
          const SizedBox(height: 16),
          if (_token != null)
            MisServiciosCard(
              get: (path) => widget.api.get(path, token: _token),
              post: (path, body) => widget.api.post(path, body, token: _token),
              bytes: (path) => widget.api.getBytes(path, token: _token),
              onAssistant: (mensaje) => widget.onAssistant?.call(mensaje),
            ),
          if (_token != null)
            EstadoPublicacionesCard(
              get: (path) => widget.api.get(path, token: _token),
              onAssistant: (mensaje) => widget.onAssistant?.call(mensaje),
            ),
          if (_token != null)
            EstadoPedidoCard(get: (path) => widget.api.get(path, token: _token)),
          if (_message != null) _notice(_message!),
          const SizedBox(height: 16),
          if (_token != null)
            VinculacionCard(
              get: (path) => widget.api.get(path, token: _token),
              post: (path, body) => widget.api.post(path, body, token: _token),
            ),
          const SizedBox(height: 12),
          FilledButton.tonal(
            onPressed: _busy ? null : _logout,
            child: const Text('Cerrar sesión'),
          ),
          const SizedBox(height: 8),
          TextButton.icon(
            onPressed: _showTerms,
            icon: const Icon(Icons.description_outlined),
            label: const Text('Términos y política de datos'),
          ),
          if (widget.onDeleteAccount != null) ...[
            const SizedBox(height: 4),
            TextButton.icon(
              onPressed: _busy
                  ? null
                  : () async {
                      final confirmar = await showDialog<bool>(
                        context: context,
                        builder: (ctx) => AlertDialog(
                          title: const Text('¿Eliminar cuenta?'),
                          content: const Text(
                            'Se abrirá el asistente para procesar la eliminación definitiva de tu cuenta CIRCULA.',
                          ),
                          actions: [
                            TextButton(
                              onPressed: () => Navigator.pop(ctx, false),
                              child: const Text('Cancelar'),
                            ),
                            FilledButton(
                              onPressed: () => Navigator.pop(ctx, true),
                              child: const Text('Continuar'),
                            ),
                          ],
                        ),
                      );
                      if (confirmar == true) {
                        widget.onDeleteAccount!();
                      }
                    },
              icon: const Icon(Icons.delete_outline, color: Colors.red),
              label: const Text(
                'Eliminar mi cuenta',
                style: TextStyle(color: Colors.red),
              ),
            ),
          ],
        ],
      );

  Widget _buildForm() => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            'Mi cuenta CIRCULA',
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const SizedBox(height: 8),
          Text(
            _isSignup
                ? 'Regístrate una sola vez en CIRCULA. Tu cuenta se revisará antes de activarse.'
                : _isLink
                    ? 'Usa el código que ya tienes en el bot. No creamos otra cuenta ni cambiamos tu plan.'
                    : 'Entra con tu código CIRCULA y tu contraseña.',
          ),
          const SizedBox(height: 16),
          SegmentedButton<String>(
            segments: const [
              ButtonSegment(value: 'login', label: Text('Entrar')),
              ButtonSegment(value: 'link', label: Text('Vincular cuenta')),
              ButtonSegment(value: 'signup', label: Text('Crear cuenta')),
            ],
            selected: {_mode},
            onSelectionChanged: _busy
                ? null
                : (selection) => setState(() {
                      _mode = selection.first;
                      _message = null;
                      _state = null;
                      _selectedMunicipality = null;
                    }),
          ),
          const SizedBox(height: 16),
          if (!_isSignup) ...[
            TextField(
              controller: _code,
              keyboardType: TextInputType.number,
              autofillHints: const [AutofillHints.username],
              inputFormatters: [CircPrefixFormatter()],
              decoration: const InputDecoration(
                labelText: 'Código CIRCULA',
                hintText: 'CIRC-10010',
                prefixIcon: Icon(Icons.badge_outlined),
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
          ],
          if (_isSignup) ...[
            TextField(
              controller: _code,
              textCapitalization: TextCapitalization.characters,
              inputFormatters: [
                FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9-]')),
                UpperCaseTextFormatter(),
              ],
              decoration: const InputDecoration(
                labelText: 'Código CIRCULA (solo si reenvías una solicitud)',
                hintText: 'Déjalo vacío si es tu primer registro',
                prefixIcon: Icon(Icons.badge_outlined),
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Si rechazaron tu registro, escribe el código que recibiste para conservarlo.',
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _name,
              textCapitalization: TextCapitalization.words,
              autofillHints: const [AutofillHints.name],
              decoration: const InputDecoration(
                labelText: 'Nombre completo',
                prefixIcon: Icon(Icons.person_outline),
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              decoration: const InputDecoration(
                labelText: 'Correo electrónico',
                prefixIcon: Icon(Icons.email_outlined),
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _phone,
              keyboardType: TextInputType.phone,
              autofillHints: const [AutofillHints.telephoneNumber],
              decoration: const InputDecoration(
                labelText: 'Celular / WhatsApp',
                prefixIcon: Icon(Icons.phone_outlined),
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            MunicipalityAutocomplete(
              api: widget.api,
              label: 'Municipio o ciudad de residencia',
              onChanged: (municipality) => setState(() {
                _selectedMunicipality = municipality;
              }),
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: _busy ? null : _chooseBirthDate,
              icon: const Icon(Icons.calendar_month_outlined),
              label: Text(
                _birthDate == null
                    ? 'Seleccionar fecha de nacimiento'
                    : 'Nacimiento: ${_displayBirthDate(_birthDate!)}',
              ),
            ),
            const Text(
              'La fecha debe coincidir con la del documento. El servidor intentará '
              'leerla localmente; el administrador siempre revisará el resultado.',
            ),
            const SizedBox(height: 12),
            const Text(
              'Si te está invitando un Embajador de CIRCULA:',
              style: TextStyle(fontWeight: FontWeight.w600),
            ),
            SegmentedButton<bool>(
              segments: const [
                ButtonSegment(
                    value: true, label: Text('SÍ, tengo el código')),
                ButtonSegment(
                    value: false, label: Text('NO, continuar')),
              ],
              selected: {_invitedByAmbassador},
              onSelectionChanged: _busy
                  ? null
                  : (selection) =>
                      setState(() => _invitedByAmbassador = selection.first),
            ),
            if (_invitedByAmbassador) ...[
              const SizedBox(height: 8),
              TextField(
                controller: _referral,
                textCapitalization: TextCapitalization.characters,
                inputFormatters: [
                  FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9-]')),
                  UpperCaseTextFormatter(),
                ],
                decoration: const InputDecoration(
                  labelText: 'Pon aquí el código que te suministró',
                  hintText: 'EMB-AB12CD',
                  prefixIcon: Icon(Icons.card_giftcard_outlined),
                  border: OutlineInputBorder(),
                ),
              ),
            ],
            const SizedBox(height: 12),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              value: _confirmsAdult,
              onChanged: _busy
                  ? null
                  : (value) => setState(() => _confirmsAdult = value ?? false),
              title: const Text('Confirmo que soy mayor de 18 años.'),
              controlAffinity: ListTileControlAffinity.leading,
            ),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              value: _acceptsTerms,
              onChanged: _busy
                  ? null
                  : (value) => setState(() => _acceptsTerms = value ?? false),
              title: const Text(
                'He leído y acepto los términos de CIRCULA.',
              ),
              controlAffinity: ListTileControlAffinity.leading,
            ),
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(
                onPressed: _busy ? null : _showTerms,
                icon: const Icon(Icons.description_outlined),
                label: const Text('Leer términos completos'),
              ),
            ),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              value: _authorizesData,
              onChanged: _busy
                  ? null
                  : (value) => setState(() => _authorizesData = value ?? false),
              title: const Text(
                'Autorizo verificar mi identidad y tratar mis datos para este registro.',
              ),
              controlAffinity: ListTileControlAffinity.leading,
            ),
          ],
          TextField(
            controller: _password,
            obscureText: !_showPassword,
            autofillHints: const [AutofillHints.password],
            decoration: InputDecoration(
              labelText: 'Contraseña (mínimo 12 caracteres)',
              prefixIcon: const Icon(Icons.lock_outline),
              border: const OutlineInputBorder(),
              suffixIcon: IconButton(
                tooltip: _showPassword ? 'Ocultar contraseña' : 'Ver contraseña',
                icon: Icon(_showPassword
                    ? Icons.visibility_off_outlined
                    : Icons.visibility_outlined),
                onPressed: () =>
                    setState(() => _showPassword = !_showPassword),
              ),
            ),
          ),
          if (_isSignup || _isLink) ...[
            const SizedBox(height: 12),
            TextField(
              controller: _confirmation,
              obscureText: !_showPassword,
              decoration: const InputDecoration(
                labelText: 'Repite la contraseña',
                prefixIcon: Icon(Icons.lock_reset_outlined),
                border: OutlineInputBorder(),
              ),
            ),
          ],
          if (_isSignup || _isLink) ...[
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              value: _securityQuestion.isEmpty ? null : _securityQuestion,
              isExpanded: true,
              decoration: const InputDecoration(
                labelText: 'Pregunta de seguridad',
                prefixIcon: Icon(Icons.help_outline),
                border: OutlineInputBorder(),
              ),
              items: [
                for (final e in _securityQuestions.entries)
                  DropdownMenuItem(
                      value: e.key,
                      child: Text(e.value, overflow: TextOverflow.ellipsis)),
              ],
              onChanged: _busy
                  ? null
                  : (v) => setState(() => _securityQuestion = v ?? ''),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _securityAnswer,
              maxLength: 80,
              decoration: const InputDecoration(
                labelText: 'Tu respuesta (te la pediremos si olvidas la contraseña)',
                prefixIcon: Icon(Icons.key_outlined),
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 8),
            _documentPicker(
              label: 'Cara frontal del documento',
              image: _frontDocument,
              onPressed: () => _chooseDocument(true),
            ),
            const SizedBox(height: 8),
            _documentPicker(
              label: 'Cara posterior del documento',
              image: _backDocument,
              onPressed: () => _chooseDocument(false),
            ),
            const SizedBox(height: 8),
            const Text(
              'Las imágenes solo se usan para revisar esta solicitud. '
              'Un administrador debe revisar los documentos y aprobar el registro o vínculo.',
              style: TextStyle(color: Color(0xff526762)),
            ),
          ],
          if (_message != null) _notice(_message!),
          if (!_isSignup && !_isLink)
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: _busy ? null : _forgotPassword,
                child: const Text('¿Olvidaste tu contraseña?'),
              ),
            ),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: _busy ? null : _submit,
            child: _busy
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : Text(
                    _isSignup || _isLink ? 'Enviar para revisión' : 'Entrar',
                  ),
          ),
        ],
      );

  Widget _documentPicker({
    required String label,
    required XFile? image,
    required VoidCallback onPressed,
  }) =>
      OutlinedButton.icon(
        onPressed: _busy ? null : onPressed,
        icon: Icon(image == null
            ? Icons.add_a_photo_outlined
            : Icons.check_circle_outline),
        label: Text(image?.name ?? label),
      );

  Widget _notice(String message) => Container(
        margin: const EdgeInsets.only(top: 16),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: _state == 'pending'
              ? const Color(0xfffff4d6)
              : const Color(0xffd9f5eb),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Text(message, textAlign: TextAlign.center),
      );
}

/// Mantiene "CIRC-" ya escrito: la persona solo digita su número (CIRC-10010).
class CircPrefixFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
      TextEditingValue oldValue, TextEditingValue newValue) {
    final limpio = newValue.text.toUpperCase();
    final resto = limpio
        .replaceFirst(RegExp(r'^(CIRC-?|CIR|CI|C)'), '')
        .replaceAll(RegExp(r'[^0-9]'), '');
    final texto = 'CIRC-$resto';
    return TextEditingValue(
        text: texto, selection: TextSelection.collapsed(offset: texto.length));
  }
}

class UpperCaseTextFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) =>
      newValue.copyWith(text: newValue.text.toUpperCase());
}

class HomePage extends StatefulWidget {
  const HomePage({
    this.api,
    this.accountTokenStore = const SecureAuthTokenStore(),
    super.key,
  });

  final ApiClient? api;
  final AuthTokenStore accountTokenStore;

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  late final _api = widget.api ?? ApiClient();
  int _tab = 0;
  bool _assistantMounted = false;
  String? _assistantPrompt;
  String? _assistantAction;
  int _assistantRequest = 0;

  void _openAssistant([String? prompt]) {
    // «@@boton_id» = abrir el asistente y pulsar ese botón del flujo (p. ej. el panel de un restaurante).
    final directo = prompt != null && prompt.startsWith('@@') ? prompt.substring(2) : null;
    setState(() {
      _assistantPrompt = directo != null ? null : prompt;
      _assistantAction = directo;
      _assistantRequest++;
      _assistantMounted = true;
      _tab = 6;
    });
  }

  void _openStoreConsultation(Map<String, dynamic> item) {
    final productId = item['producto_id'];
    final action = item['accion_chat'] ??
        item['chat_action'] ??
        (productId != null ? 'tienda_consultar:$productId' : null);
    final product = item['producto'] ?? item['product'] ?? 'este producto';
    final store = item['tienda'] ?? 'esta tienda';
    setState(() {
      _assistantAction = action is String && action.isNotEmpty ? action : null;
      _assistantPrompt = _assistantAction == null
          ? 'Quiero consultar por $product de $store.'
          : null;
      _assistantRequest++;
      _assistantMounted = true;
      _tab = 6;
    });
  }

  void _openStoreOrder(Map<String, dynamic> item) {
    final productId = item['producto_id'];
    final action = item['accion_pedir'] ??
        item['order_action'] ??
        (productId != null ? 'tienda_pedir:$productId' : null);
    setState(() {
      _assistantAction = action is String && action.isNotEmpty ? action : null;
      _assistantPrompt = null;
      _assistantRequest++;
      _assistantMounted = true;
      _tab = 6;
    });
  }

  void _openStoreCatalog() {
    setState(() => _tab = 3);
  }

  void _startCategoryRequest(String category) {
    final action = switch (category) {
      'tiendas_registro' => 'tiendas',
      'restaurante_pedido' => 'restaurantes',
      _ => category,
    };
    setState(() {
      _assistantPrompt = null;
      _assistantAction = action;
      _assistantRequest++;
      _assistantMounted = true;
      _tab = 6;
    });
  }

  Future<void> _registerRestaurant() async {
    final token = await widget.accountTokenStore.read();
    if (!mounted) return;
    if (token == null || token.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text(
                'Inicia sesión en Mi cuenta antes de registrar tu restaurante.')),
      );
      setState(() => _tab = 7);
      return;
    }
    List<Map<String, dynamic>> categories;
    List<Map<String, dynamic>> municipalities;
    try {
      final results = await Future.wait([
        _api.getRestaurantCategories(),
        _api.getMunicipalities(),
      ]);
      categories = results[0];
      municipalities = results[1];
    } on ApiException catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(error.message)));
      }
      return;
    }
    if (categories.isEmpty || municipalities.isEmpty) return;

    final name = TextEditingController();
    final description = TextEditingController();
    final zone = TextEditingController();
    final hours = TextEditingController();
    final formKey = GlobalKey<FormState>();
    Map<String, dynamic>? selectedMunicipality;
    var selectedCategory = categories.first['slug'] as String;
    var delivery = 'Por definir';
    XFile? logo;
    XFile? document;
    String documentMime = 'application/pdf';
    var selectedDocumentType = 'RUT';
    var busy = false;
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          title: const Text('Vincula tu restaurante'),
          content: Form(
            key: formKey,
            child: SizedBox(
              width: 520,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    TextFormField(
                        controller: name,
                        decoration: const InputDecoration(labelText: 'Nombre'),
                        validator: (v) => (v?.trim().length ?? 0) < 2
                            ? 'Escribe el nombre.'
                            : null),
                    TextFormField(
                        controller: description,
                        decoration:
                            const InputDecoration(labelText: 'Descripción'),
                        maxLength: 1200,
                        maxLines: 3),
                    Autocomplete<Map<String, dynamic>>(
                      displayStringForOption: (item) =>
                          item['etiqueta'] as String? ?? '',
                      optionsBuilder: (value) {
                        final query = value.text.trim().toLowerCase();
                        if (query.length < 2) {
                          return const Iterable<Map<String, dynamic>>.empty();
                        }
                        return municipalities
                            .where((item) => (item['etiqueta'] as String? ?? '')
                                .toLowerCase()
                                .contains(query))
                            .take(12);
                      },
                      onSelected: (item) {
                        selectedMunicipality = item;
                      },
                      fieldViewBuilder:
                          (context, controller, focusNode, onSubmitted) {
                        return TextFormField(
                          controller: controller,
                          focusNode: focusNode,
                          decoration: const InputDecoration(
                              labelText: 'Municipio (elige una sugerencia)'),
                          validator: (v) => selectedMunicipality == null ||
                                  (v ?? '').trim() !=
                                      (selectedMunicipality?['etiqueta'] ?? '')
                              ? 'Elige el municipio del listado.'
                              : null,
                          onChanged: (_) => selectedMunicipality = null,
                        );
                      },
                      optionsViewBuilder: (context, onSelected, options) =>
                          Align(
                        alignment: Alignment.topLeft,
                        child: Material(
                          elevation: 4,
                          child: SizedBox(
                            height: 220,
                            child: ListView.builder(
                              padding: EdgeInsets.zero,
                              itemCount: options.length,
                              itemBuilder: (context, index) {
                                final item = options.elementAt(index);
                                return ListTile(
                                  title:
                                      Text(item['etiqueta'] as String? ?? ''),
                                  onTap: () => onSelected(item),
                                );
                              },
                            ),
                          ),
                        ),
                      ),
                    ),
                    DropdownButtonFormField<String>(
                      initialValue: selectedCategory,
                      decoration:
                          const InputDecoration(labelText: 'Tipo de comida'),
                      items: categories
                          .map((item) => DropdownMenuItem(
                                value: item['slug'] as String,
                                child: Text(
                                    '${item['emoji'] ?? ''} ${item['nombre'] ?? ''}'
                                        .trim()),
                              ))
                          .toList(),
                      onChanged: (value) {
                        if (value != null) {
                          setDialogState(() => selectedCategory = value);
                        }
                      },
                    ),
                    TextFormField(
                        controller: zone,
                        decoration:
                            const InputDecoration(labelText: 'Barrio o zona'),
                        maxLength: 160),
                    TextFormField(
                        controller: hours,
                        decoration: const InputDecoration(labelText: 'Horario'),
                        maxLength: 240),
                    DropdownButtonFormField<String>(
                      initialValue: delivery,
                      decoration: const InputDecoration(
                          labelText: 'Modalidad de entrega'),
                      items: const [
                        DropdownMenuItem(
                            value: 'Domicilio propio',
                            child: Text('Domicilio propio')),
                        DropdownMenuItem(
                            value: 'Recoger en el restaurante',
                            child: Text('Recoger en el restaurante')),
                        DropdownMenuItem(
                            value: 'Por definir', child: Text('Por definir')),
                      ],
                      onChanged: (value) {
                        if (value != null) {
                          setDialogState(() => delivery = value);
                        }
                      },
                    ),
                    const SizedBox(height: 8),
                    OutlinedButton.icon(
                      onPressed: busy
                          ? null
                          : () async {
                              final picked = await ImagePicker()
                                  .pickImage(source: ImageSource.gallery);
                              if (picked != null) {
                                setDialogState(() => logo = picked);
                              }
                            },
                      icon: const Icon(Icons.image_outlined),
                      label: Text(logo?.name ?? 'Elegir logo o imagen'),
                    ),
                    OutlinedButton.icon(
                      onPressed: busy
                          ? null
                          : () async {
                              final file = await FilePicker.pickFile(
                                type: FileType.custom,
                                allowedExtensions: const [
                                  'pdf',
                                  'jpg',
                                  'jpeg',
                                  'png'
                                ],
                              );
                              if (file != null) {
                                document = file.xFile;
                                final extension =
                                    file.name.split('.').last.toLowerCase();
                                documentMime = switch (extension) {
                                  'jpg' || 'jpeg' => 'image/jpeg',
                                  'png' => 'image/png',
                                  _ => 'application/pdf',
                                };
                                setDialogState(() {});
                              }
                            },
                      icon: const Icon(Icons.description_outlined),
                      label: Text(
                          document?.name ?? 'Elegir RUT o Cámara de Comercio'),
                    ),
                    DropdownButtonFormField<String>(
                      initialValue: selectedDocumentType,
                      decoration:
                          const InputDecoration(labelText: 'Tipo de documento'),
                      items: const [
                        DropdownMenuItem(value: 'RUT', child: Text('RUT')),
                        DropdownMenuItem(
                            value: 'Cámara de Comercio',
                            child: Text('Cámara de Comercio')),
                      ],
                      onChanged: (value) {
                        if (value != null) {
                          setDialogState(() => selectedDocumentType = value);
                        }
                      },
                    ),
                  ],
                ),
              ),
            ),
          ),
          actions: [
            TextButton(
                onPressed: busy ? null : () => Navigator.pop(dialogContext),
                child: const Text('Cancelar')),
            FilledButton(
              onPressed: busy
                  ? null
                  : () async {
                      if (!(formKey.currentState?.validate() ?? false)) return;
                      if (logo == null ||
                          document == null ||
                          selectedMunicipality == null) {
                        ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                                content: Text(
                                    'Selecciona municipio, logo y documento.')));
                        return;
                      }
                      setDialogState(() => busy = true);
                      try {
                        final logoBytes = await logo!.readAsBytes();
                        final logoMime =
                            switch ((logo!.mimeType ?? '').toLowerCase()) {
                          'image/png' => 'image/png',
                          'image/webp' => 'image/webp',
                          _ => 'image/jpeg',
                        };
                        final result = await _api.registerRestaurant(
                          token: token,
                          fields: {
                            'nombre': name.text.trim(),
                            'descripcion': description.text.trim(),
                            'codigo_municipio': selectedMunicipality!['codigo'],
                            'categoria_slug': selectedCategory,
                            'zona': zone.text.trim(),
                            'horario': hours.text.trim(),
                            'modalidad_entrega': delivery,
                            'documento_tipo': selectedDocumentType,
                          },
                          logoBytes: logoBytes,
                          logoMime: logoMime,
                          documentBytes: await document!.readAsBytes(),
                          documentMime: documentMime,
                        );
                        if (mounted) {
                          Navigator.pop(dialogContext);
                          ScaffoldMessenger.of(this.context).showSnackBar(
                            SnackBar(
                                content: Text(result['mensaje'] as String? ??
                                    'Restaurante registrado.')),
                          );
                        }
                      } on ApiException catch (error) {
                        setDialogState(() => busy = false);
                        ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text(error.message)));
                      } catch (_) {
                        setDialogState(() => busy = false);
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                              content: Text(
                                  'No se pudo enviar el registro. Revisa los archivos y vuelve a intentar.')),
                        );
                      }
                    },
              child: Text(busy ? 'Enviando…' : 'Registrar restaurante'),
            ),
          ],
        ),
      ),
    );
    name.dispose();
    description.dispose();
    zone.dispose();
    hours.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: Image.asset(
                'assets/branding/circula_logo.jpg',
                width: 38,
                height: 38,
                fit: BoxFit.cover,
                semanticLabel: 'Logo de CIRCULA',
              ),
            ),
            const SizedBox(width: 10),
            const Flexible(
              child: Text(
                'CIRCULA MARKET',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: _circulaDeep,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.1,
                ),
              ),
            ),
          ],
        ),
        backgroundColor: Theme.of(context).colorScheme.surface,
        actions: [
          IconButton(
            tooltip: 'Acceso del equipo (CRM)',
            icon: const Icon(Icons.badge_outlined),
            onPressed: () => setState(() => _tab = 8),
          ),
        ],
      ),
      body: Row(
        children: [
          _SideNavigation(
            selectedIndex: _tab,
            onSelected: (index) => setState(() {
              if (index == 6) _assistantMounted = true;
              _tab = index;
            }),
          ),
          Expanded(
            child: IndexedStack(
              index: _tab,
              children: [
                for (final section in const [
                  LandingSection.home,
                  LandingSection.services,
                ])
                  CirculaLandingPage(
                    section: section,
                    api: _api,
                    onBrowseRestaurants: () => setState(() => _tab = 2),
                    onBrowseStores: _openStoreCatalog,
                    onAssistant: _openAssistant,
                    onAccount: () => setState(() => _tab = 7),
                    onCategoryRequest: _startCategoryRequest,
                    onRegisterRestaurant: _registerRestaurant,
                    onExplore: () => setState(() => _tab = 1),
                    tokenStore: widget.accountTokenStore,
                  ),
                RestaurantCatalog(
                  api: _api,
                  onRegisterRestaurant: _registerRestaurant,
                ),
                StoreCatalogPage(
                  api: _api,
                  onConsultProduct: _openStoreConsultation,
                  onOrderProduct: _openStoreOrder,
                  onRegisterStore: () =>
                      _startCategoryRequest('tiendas_registro'),
                ),
                RegaladoPage(
                  onExplore: () => _startCategoryRequest('regalado'),
                ),
                CirculaLandingPage(
                  section: LandingSection.plans,
                  api: _api,
                  onBrowseRestaurants: () => setState(() => _tab = 2),
                  onBrowseStores: _openStoreCatalog,
                  onAssistant: _openAssistant,
                  onAccount: () => setState(() => _tab = 7),
                  onCategoryRequest: _startCategoryRequest,
                  onRegisterRestaurant: _registerRestaurant,
                  tokenStore: widget.accountTokenStore,
                ),
                if (_assistantMounted)
                  AssistantPage(
                    key: ValueKey(_assistantRequest),
                    api: _api,
                    initialPrompt: _assistantPrompt,
                    initialAction: _assistantAction,
                    accountTokenStore: widget.accountTokenStore,
                    bindingStore: const SecureChatBindingStore(),
                  )
                else
                  const SizedBox.shrink(),
                AuthPage(
                  api: _api,
                  tokenStore: widget.accountTokenStore,
                  onAssistant: _openAssistant,
                  onDeleteAccount: () => _openAssistant(
                    'Solicito eliminar mi cuenta de CIRCULA.',
                  ),
                ),
                CrmPage(apiBaseUrl: _normalizedApiBase(_apiBase)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SideNavigation extends StatelessWidget {
  const _SideNavigation({
    required this.selectedIndex,
    required this.onSelected,
  });

  final int selectedIndex;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    const destinations = <(IconData, String)>[
      (Icons.home_outlined, 'Inicio'),
      (Icons.category_outlined, 'Servicios'),
      (Icons.restaurant_menu, 'Restaurantes'),
      (Icons.storefront_outlined, 'Tiendas y panaderías'),
      (Icons.card_giftcard_outlined, 'Regalado'),
      (Icons.workspace_premium_outlined, 'Planes'),
      (Icons.support_agent, 'Asistente'),
      (Icons.person_outline, 'Mi cuenta'),
      (Icons.badge_outlined, 'Equipo'),
    ];
    return Container(
      width: 90,
      decoration: const BoxDecoration(
        color: Color(0xffe6f9f1),
        borderRadius: BorderRadius.only(
          topRight: Radius.elliptical(55, 180),
          bottomRight: Radius.elliptical(55, 180),
        ),
      ),
      child: ListView.builder(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 5),
        itemCount: destinations.length,
        itemBuilder: (context, index) {
          final selected = index == selectedIndex;
          final destination = destinations[index];
          return Padding(
            padding: const EdgeInsets.symmetric(vertical: 2),
            child: Material(
              color: selected ? const Color(0xffbcefdc) : Colors.transparent,
              borderRadius: BorderRadius.circular(20),
              child: InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () => onSelected(index),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(destination.$1,
                          size: 23,
                          color: selected ? _circulaMintDark : _circulaDeep),
                      const SizedBox(height: 3),
                      Text(
                        destination.$2,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: _circulaDeep,
                          fontSize: 10,
                          fontWeight:
                              selected ? FontWeight.w800 : FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

enum LandingSection { all, home, services, plans }

class CirculaLandingPage extends StatefulWidget {
  const CirculaLandingPage({
    required this.api,
    required this.onBrowseRestaurants,
    required this.onBrowseStores,
    required this.onAssistant,
    required this.onAccount,
    required this.onCategoryRequest,
    required this.onRegisterRestaurant,
    this.onExplore,
    this.section = LandingSection.all,
    this.tokenStore = const SecureAuthTokenStore(),
    super.key,
  });

  final AuthTokenStore tokenStore;
  final ApiClient api;
  final VoidCallback onBrowseRestaurants;
  final VoidCallback onBrowseStores;
  final ValueChanged<String?> onAssistant;
  final VoidCallback onAccount;
  final ValueChanged<String> onCategoryRequest;
  final VoidCallback onRegisterRestaurant;
  final VoidCallback? onExplore;
  final LandingSection section;

  @override
  State<CirculaLandingPage> createState() => _CirculaLandingPageState();
}

class _CirculaLandingPageState extends State<CirculaLandingPage> {
  late final CarritoAcciones _carrito = CarritoAcciones(
    get: (path) async {
      final t = await widget.tokenStore.read();
      if (t == null || t.isEmpty) throw const CarritoSinSesion();
      return widget.api.get(path, token: t);
    },
    post: (path, body) async {
      final t = await widget.tokenStore.read();
      if (t == null || t.isEmpty) throw const CarritoSinSesion();
      return widget.api.post(path, body, token: t);
    },
    onAssistant: widget.onAssistant,
    onAccount: widget.onAccount,
  );
  late Future<List<Map<String, dynamic>>> _categoryRequest;
  static const _showcaseItems = <_ShowcaseItem>[
    _ShowcaseItem(
      title: 'Bicicleta de montaña · ejemplo',
      type: 'Producto',
      category: 'Movilidad',
      city: 'Bogotá',
      description: 'Publicación de muestra para ilustrar la vitrina VIP.',
      price: r'$600.000 COP',
      plan: 'Premium',
      emoji: '🚲',
      vip: true,
      demo: true,
    ),
    _ShowcaseItem(
      title: 'Asesoría virtual · ejemplo',
      type: 'Servicio',
      category: 'Asistencia virtual',
      city: 'Medellín',
      description: 'Ejemplo de un servicio intangible publicado en CIRCULA.',
      price: 'Consultar',
      plan: 'Medio',
      emoji: '🩺',
      vip: false,
      demo: true,
    ),
    _ShowcaseItem(
      title: 'Apartamento · ejemplo',
      type: 'Inmueble',
      category: 'Arriendo',
      city: 'Cali',
      description: 'Ejemplo de inmueble. No es una oferta disponible.',
      price: 'Consultar',
      plan: 'Inicial',
      emoji: '🏠',
      vip: false,
      demo: true,
    ),
    _ShowcaseItem(
      title: 'Silla de escritorio · ejemplo',
      type: 'Producto',
      category: 'Hogar',
      city: 'Bogotá',
      description: 'Producto de muestra; no está publicado para venta.',
      price: r'$180.000 COP',
      plan: 'Gratis',
      emoji: '🪑',
      demo: true,
    ),
    _ShowcaseItem(
      title: 'Clases de inglés · ejemplo',
      type: 'Servicio',
      category: 'Educación',
      city: 'Barranquilla',
      description: 'Servicio de muestra para ver cómo rota el catálogo.',
      price: 'Consultar',
      plan: 'Gratis',
      emoji: '📚',
      demo: true,
    ),
    _ShowcaseItem(
      title: 'Casa familiar · ejemplo',
      type: 'Inmueble',
      category: 'Venta',
      city: 'Bucaramanga',
      description: 'Inmueble de muestra; no es una publicación real.',
      price: 'Consultar',
      plan: 'Gratis',
      emoji: '🏡',
      demo: true,
    ),
  ];

  static const _plans = <_PlanSummary>[
    _PlanSummary(
      'Gratis',
      r'$0',
      '18%',
      'PARA EMPEZAR',
      ['Beneficios básicos', 'Hasta 1 inmueble publicado al tiempo'],
    ),
    _PlanSummary(
      'Inicial',
      r'$10.000',
      '14%',
      'MÁS ALCANCE',
      [
        '1 publicación destacada por semana en Telegram y WhatsApp',
        'Hasta 2 inmuebles publicados al tiempo',
      ],
    ),
    _PlanSummary(
      'Medio',
      r'$20.000',
      '10%',
      'MÁS PRIORIDAD',
      [
        'Mejores beneficios de difusión y prioridad',
        'Hasta 5 inmuebles publicados al tiempo'
      ],
    ),
    _PlanSummary(
      'Premium',
      r'$30.000',
      '5%',
      'VITRINA VIP',
      [
        '3 publicaciones por semana',
        'Catálogo en Telegram y WhatsApp',
        'Redes sociales y acceso a trueques',
        'Hasta 10 inmuebles publicados al tiempo',
      ],
      premium: true,
    ),
  ];

  late int _vipIndex;
  late int _itemIndex;
  List<_ShowcaseItem> _marketItems =
      _showcaseItems.where((item) => !item.vip).toList(growable: false);
  List<_ShowcaseItem> _vipMarketItems =
      _showcaseItems.where((item) => item.vip).toList(growable: false);
  String _marketStatus = 'Ejemplos demostrativos · no son publicaciones reales';
  Timer? _vipTimer;
  Timer? _itemTimer;
  Timer? _interactionTimer;
  bool _showcaseHovered = false;
  bool _showcasePaused = false;
  bool _heroExpanded = false;
  double _showcaseDragDistance = 0;

  List<_ShowcaseItem> get _vipItems => _vipMarketItems;

  int _planPriority(String plan) =>
      const {'Premium': 3, 'Medio': 2, 'Inicial': 1}[plan] ?? 0;

  @override
  void initState() {
    super.initState();
    _categoryRequest = widget.section == LandingSection.all ||
            widget.section == LandingSection.services
        ? widget.api.getCategories()
        : Future.value(const []);
    _vipIndex = 0;
    _itemIndex = 0;
    if (widget.section == LandingSection.all ||
        widget.section == LandingSection.home) {
      _loadShowcaseCatalog();
    }
    if (widget.section != LandingSection.all &&
        widget.section != LandingSection.home) {
      return;
    }
    _vipTimer = Timer.periodic(const Duration(milliseconds: 8500), (_) {
      if (mounted &&
          _vipItems.isNotEmpty &&
          !_showcaseHovered &&
          !_showcasePaused) {
        setState(() => _vipIndex = (_vipIndex + 1) % _vipItems.length);
      }
    });
    _itemTimer = Timer.periodic(const Duration(seconds: 7), (_) {
      if (mounted &&
          _marketItems.isNotEmpty &&
          !_showcaseHovered &&
          !_showcasePaused) {
        setState(() => _itemIndex = (_itemIndex + 1) % _marketItems.length);
      }
    });
  }

  Future<void> _loadShowcaseCatalog() async {
    try {
      final responses = await Future.wait([
        widget.api.getStoreCatalog(),
        widget.api.getRestaurantCatalog(),
      ]);
      final loaded = <_ShowcaseItem>[];
      final storeItems = responses[0]['items'];
      if (storeItems is List) {
        for (final raw in storeItems.whereType<Map<String, dynamic>>()) {
          final productId = int.tryParse('${raw['producto_id'] ?? ''}');
          final price = raw['precio_cop'];
          final numericPrice =
              price is num ? price.toInt() : int.tryParse('$price') ?? 0;
          final plan = raw['plan'] as String? ?? 'Gratis';
          loaded.add(_ShowcaseItem(
            title: raw['producto'] as String? ?? 'Producto de tienda',
            type: 'Producto',
            category: raw['tipo_negocio'] as String? ?? 'Tienda',
            city: raw['ciudad'] as String? ?? '',
            description: raw['descripcion'] as String? ?? '',
            price: numericPrice > 0
                ? '\$${numericPrice.toString()} COP'
                : 'Consultar',
            plan: plan,
            emoji: '🛍️',
            imageUrl: productId == null
                ? ''
                : widget.api.storeProductPhotoUrl(productId),
            vip: raw['vip_eligible'] == true,
            offerId: productId == null ? 0 : 1000000000 + productId,
          ));
        }
      }
      final restaurantItems = responses[1]['items'];
      if (restaurantItems is List) {
        for (final raw in restaurantItems.whereType<Map<String, dynamic>>()) {
          final category = raw['categoria'];
          final categoryName = category is Map<String, dynamic>
              ? category['nombre'] as String? ?? 'Restaurante'
              : 'Restaurante';
          final plan = raw['plan'] as String? ?? 'Gratis';
          loaded.add(_ShowcaseItem(
            title: raw['nombre'] as String? ?? 'Restaurante CIRCULA',
            type: 'Restaurante',
            category: categoryName,
            city: raw['ciudad'] as String? ?? '',
            description: raw['descripcion'] as String? ?? '',
            price: 'Consulta su menú',
            plan: plan,
            emoji: '🍽️',
            imageUrl: widget.api.chatAssetUrl(raw['logo_url'] as String? ?? ''),
            vip: raw['vip_eligible'] == true,
          ));
        }
      }
      if (!mounted) return;
      final vipItems = loaded.where((item) => item.vip).toList()
        ..sort(
            (a, b) => _planPriority(b.plan).compareTo(_planPriority(a.plan)));
      final regularItems = loaded.where((item) => !item.vip).toList()
        ..sort(
            (a, b) => _planPriority(b.plan).compareTo(_planPriority(a.plan)));
      setState(() {
        _marketItems = loaded.isEmpty
            ? _showcaseItems.where((item) => !item.vip).toList(growable: false)
            : regularItems;
        _vipMarketItems = loaded.isEmpty
            ? _showcaseItems.where((item) => item.vip).toList(growable: false)
            : vipItems;
        _marketStatus = loaded.isEmpty
            ? 'Aún no hay publicaciones aprobadas; se muestran ejemplos demostrativos.'
            : 'Catálogo compartido · publicaciones aprobadas de tiendas y restaurantes.';
        _itemIndex = 0;
        _vipIndex = 0;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _marketItems =
            _showcaseItems.where((item) => !item.vip).toList(growable: false);
        _vipMarketItems =
            _showcaseItems.where((item) => item.vip).toList(growable: false);
        _marketStatus =
            'No se pudo conectar el catálogo; se muestran ejemplos demostrativos.';
      });
    }
  }

  @override
  void dispose() {
    _vipTimer?.cancel();
    _itemTimer?.cancel();
    _interactionTimer?.cancel();
    super.dispose();
  }

  void _pauseShowcase() {
    _interactionTimer?.cancel();
    _showcasePaused = true;
    _interactionTimer = Timer(const Duration(seconds: 8), () {
      _showcasePaused = false;
    });
  }

  Widget _interactiveShowcase(Widget child, {required bool vip}) => MouseRegion(
        onEnter: (_) => _showcaseHovered = true,
        onExit: (_) => _showcaseHovered = false,
        child: Listener(
          onPointerDown: (_) => _pauseShowcase(),
          child: GestureDetector(
            onHorizontalDragStart: (_) => _showcaseDragDistance = 0,
            onHorizontalDragUpdate: (details) =>
                _showcaseDragDistance += details.delta.dx,
            onHorizontalDragEnd: (details) {
              if (_showcaseDragDistance.abs() < 30) return;
              final forward = _showcaseDragDistance < 0;
              setState(() {
                if (vip && _vipItems.isNotEmpty) {
                  _vipIndex =
                      (_vipIndex + (forward ? 1 : -1) + _vipItems.length) %
                          _vipItems.length;
                } else if (!vip && _marketItems.isNotEmpty) {
                  _itemIndex =
                      (_itemIndex + (forward ? 1 : -1) + _marketItems.length) %
                          _marketItems.length;
                }
              });
            },
            child: child,
          ),
        ),
      );

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 18, 16, 36),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1120),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (widget.section == LandingSection.all ||
                    widget.section == LandingSection.home) ...[
                  _buildHero(),
                  const SizedBox(height: 14),
                  _sectionHeading(
                    'NOVEDADES DE LA COMUNIDAD',
                    'Lo que circula hoy',
                    'Productos, inmuebles y servicios compartidos por usuarios de CIRCULA.',
                  ),
                  const SizedBox(height: 8),
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton.icon(
                      onPressed: () => _carrito.abrirCarrito(context),
                      icon: const Icon(Icons.shopping_cart_outlined),
                      label: const Text('Mi carrito'),
                    ),
                  ),
                  _interactiveShowcase(_buildVipShowcase(), vip: true),
                  const SizedBox(height: 30),
                  _sectionHeading(
                    'EN MOVIMIENTO',
                    'Más de CIRCULA',
                    _marketStatus,
                  ),
                  const SizedBox(height: 12),
                  _interactiveShowcase(_buildMoreItems(), vip: false),
                ],
                if (widget.section == LandingSection.all ||
                    widget.section == LandingSection.plans) ...[
                  const SizedBox(height: 30),
                  if (widget.section == LandingSection.plans)
                    const Text('Información orientativa; la integración del '
                        'flujo de pagos del bot está pendiente.'),
                  _buildPlans(),
                ],
                if (widget.section == LandingSection.all ||
                    widget.section == LandingSection.services) ...[
                  const SizedBox(height: 30),
                  if (widget.section == LandingSection.services)
                    const Text(
                        'Los formularios integrados están en desarrollo; '
                        'por ahora las categorías continúan en el asistente de la app.'),
                  _buildCategories(),
                ],
                if (widget.section == LandingSection.all) ...[
                  const SizedBox(height: 26),
                  _buildRestaurants(),
                  const SizedBox(height: 18),
                  _buildStores(),
                  const SizedBox(height: 18),
                  _buildAssistantBanner(),
                  const SizedBox(height: 18),
                  _buildAccountInvite(),
                ],
              ],
            ),
          ),
        ),
      );

  Widget _buildHero() => Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(28),
          border: Border.all(color: const Color(0xffd3f4e7)),
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xffeffff8), Color(0xfff7fffb), Color(0xffe9fff5)],
          ),
          boxShadow: const [
            BoxShadow(
              color: Color(0x140b9275),
              blurRadius: 34,
              offset: Offset(0, 12),
            ),
          ],
        ),
        child: LayoutBuilder(
          builder: (context, constraints) {
            final compact = constraints.maxWidth < 430;
            final headingSize = constraints.maxWidth < 240
                ? 15.0
                : compact
                    ? 19.0
                    : 26.0;
            final art = SizedBox(
              key: const ValueKey('home-hero-art'),
              height: compact ? 110 : 130,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: SizedBox(
                  width: 220,
                  height: 165,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      Container(
                        width: 190,
                        height: 135,
                        decoration: BoxDecoration(
                          border: Border.all(color: const Color(0xff72ddc2)),
                          borderRadius: BorderRadius.circular(100),
                        ),
                      ),
                      Container(
                        width: 138,
                        height: 138,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: RadialGradient(
                            colors: [Color(0xff64f4d1), Color(0xff078b75)],
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: Color(0x4f04aa88),
                              blurRadius: 32,
                              spreadRadius: 5,
                            ),
                          ],
                        ),
                        child: Center(
                          child: Image.asset(
                            'assets/branding/circula_logo_mark.png',
                            width: 126,
                            height: 126,
                            fit: BoxFit.contain,
                          ),
                        ),
                      ),
                      const Positioned(
                        top: 14,
                        left: 4,
                        child: _FloatingTag('🛍️', 'Comprar'),
                      ),
                      const Positioned(
                        top: 56,
                        right: 0,
                        child: _FloatingTag('🌿', 'Reutilizar'),
                      ),
                      const Positioned(
                        bottom: 10,
                        left: 20,
                        child: _FloatingTag('🤝', 'Conectar'),
                      ),
                    ],
                  ),
                ),
              ),
            );
            final buttonStyle = ButtonStyle(
              padding: const WidgetStatePropertyAll(
                EdgeInsets.symmetric(horizontal: 4, vertical: 6),
              ),
              minimumSize: const WidgetStatePropertyAll(Size(0, 48)),
              textStyle: WidgetStatePropertyAll(TextStyle(
                fontSize: compact ? 10 : 12,
                fontWeight: FontWeight.w700,
              )),
            );
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const _Eyebrow('UN MERCADO QUE NOS CONECTA'),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    Expanded(
                      flex: 11,
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: RichText(
                          key: const ValueKey('home-hero-heading'),
                          textScaler: MediaQuery.textScalerOf(context),
                          text: TextSpan(
                            style: Theme.of(context)
                                .textTheme
                                .headlineLarge
                                ?.copyWith(
                                  fontSize: headingSize,
                                  height: 1.1,
                                  fontWeight: FontWeight.w800,
                                  color: _circulaDeep,
                                  letterSpacing: -0.5,
                                ),
                            children: const [
                              TextSpan(text: 'Lo que buscas.\n'),
                              TextSpan(
                                text: 'Lo que ofreces.\n',
                                style: TextStyle(color: _circulaMintDark),
                              ),
                              TextSpan(text: 'Todo circula.'),
                            ],
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 4),
                    Expanded(flex: 9, child: art),
                  ],
                ),
                Text(
                  'Encuentra productos, servicios, restaurantes y oportunidades cerca de ti. '
                  'CIRCULA conecta a compradores y vendedores con acompañamiento humano y digital.',
                  maxLines: compact && !_heroExpanded ? 2 : null,
                  overflow: compact && !_heroExpanded
                      ? TextOverflow.ellipsis
                      : TextOverflow.visible,
                  style: const TextStyle(
                    fontSize: 12,
                    height: 1.35,
                    color: Color(0xff617875),
                  ),
                ),
                if (compact)
                  Align(
                    alignment: Alignment.centerLeft,
                    child: TextButton(
                      onPressed: () =>
                          setState(() => _heroExpanded = !_heroExpanded),
                      style: TextButton.styleFrom(
                        padding: EdgeInsets.zero,
                        minimumSize: const Size(48, 32),
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      child: Text(_heroExpanded ? 'Ver menos' : 'Leer más'),
                    ),
                  ),
                const SizedBox(height: 10),
                Row(
                  key: const ValueKey('home-hero-actions'),
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: FilledButton(
                        style: buttonStyle,
                        onPressed: widget.onExplore ??
                            () => widget.onAssistant(
                                  'Hola, quiero explorar las opciones de CIRCULA.',
                                ),
                        child: const Text('Explorar CIRCULA',
                            textAlign: TextAlign.center),
                      ),
                    ),
                    const SizedBox(width: 4),
                    Expanded(
                      child: OutlinedButton(
                        style: buttonStyle,
                        onPressed: () => widget.onAssistant(null),
                        child: const Text('Hablar con el asistente',
                            textAlign: TextAlign.center),
                      ),
                    ),
                    const SizedBox(width: 4),
                    Expanded(
                      child: TextButton(
                        style: buttonStyle,
                        onPressed: widget.onAccount,
                        child: const Text('Crear mi cuenta',
                            textAlign: TextAlign.center),
                      ),
                    ),
                  ],
                ),
              ],
            );
          },
        ),
      );

  Widget _buildVipShowcase() {
    if (_vipItems.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(22),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(24),
          gradient: const LinearGradient(
            colors: [Color(0xff0c5048), Color(0xff123c3a), Color(0xff0b6556)],
          ),
        ),
        child: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _Eyebrow('VITRINA VIP', light: true),
            SizedBox(height: 7),
            Text(
              'Publicaciones con prioridad',
              style: TextStyle(
                  color: Colors.white,
                  fontSize: 18,
                  fontWeight: FontWeight.w800),
            ),
            SizedBox(height: 8),
            Text(
              'Cuando haya publicaciones aprobadas de cuentas con plan activo, aparecerán destacadas aquí.',
              style: TextStyle(color: Color(0xffcef4e9), height: 1.5),
            ),
          ],
        ),
      );
    }
    final item = _vipItems[_vipIndex];
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 20, 18, 14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xff0c5048), Color(0xff123c3a), Color(0xff0b6556)],
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x39075d4b),
            blurRadius: 28,
            offset: Offset(0, 14),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(14),
                  gradient: const LinearGradient(
                    colors: [Color(0xff82f4d7), Color(0xff18b997)],
                  ),
                ),
                child: const Icon(Icons.star, color: Color(0xff064e43)),
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _Eyebrow('VITRINA VIP', light: true),
                    SizedBox(height: 3),
                    Text(
                      'Publicaciones con prioridad',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.auto_awesome, color: Color(0xffa5e7d7)),
            ],
          ),
          const SizedBox(height: 18),
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 350),
            child: _buildVipItem(item, key: ValueKey(item.title)),
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              _roundCarouselButton(
                icon: Icons.chevron_left,
                label: 'Publicación VIP anterior',
                onPressed: () => setState(
                  () => _vipIndex =
                      (_vipIndex - 1 + _vipItems.length) % _vipItems.length,
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '${_vipIndex + 1} / ${_vipItems.length}',
                style: const TextStyle(color: Color(0xffcef4e9), fontSize: 12),
              ),
              const SizedBox(width: 8),
              _roundCarouselButton(
                icon: Icons.chevron_right,
                label: 'Siguiente publicación VIP',
                onPressed: () => setState(
                    () => _vipIndex = (_vipIndex + 1) % _vipItems.length),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildVipItem(_ShowcaseItem item, {required Key key}) =>
      LayoutBuilder(builder: (context, constraints) {
        final wide = constraints.maxWidth > 580;
        final art = Container(
          height: wide ? 210 : 150,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            gradient: const LinearGradient(
              colors: [Color(0xffa9f8df), Color(0xff54dab9), Color(0xff138a76)],
            ),
          ),
          child: item.imageUrl.isNotEmpty
              ? ClipRRect(
                  borderRadius: BorderRadius.circular(20),
                  child: Image.network(
                    item.imageUrl,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => Center(
                      child: Text(item.emoji,
                          style: const TextStyle(fontSize: 76)),
                    ),
                  ),
                )
              : Center(
                  child:
                      Text(item.emoji, style: const TextStyle(fontSize: 76))),
        );
        final copy = Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: const Color(0xffa8f8df),
                borderRadius: BorderRadius.circular(30),
              ),
              child: Text(
                item.demo
                    ? 'EJEMPLO · VIP ${item.plan.toUpperCase()}'
                    : 'DESTACADO · ${item.plan.toUpperCase()}',
                style: const TextStyle(
                  color: Color(0xff075449),
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
            const SizedBox(height: 12),
            Text(
              item.title,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 23,
                height: 1.15,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              item.price,
              style: const TextStyle(
                color: Color(0xffa7f7db),
                fontSize: 18,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              item.demo
                  ? 'Ejemplo demostrativo · no disponible'
                  : [item.type, item.category, item.city]
                      .where((value) => value.isNotEmpty)
                      .join(' · '),
              style: const TextStyle(color: Color(0xffd0e8e1), fontSize: 11),
            ),
            const SizedBox(height: 8),
            if (item.offerId > 0 && !item.demo)
              CompraBotones(acciones: _carrito, ofertaId: item.offerId)
            else
              OutlinedButton(
                onPressed: item.demo
                    ? null
                    : () => widget.onAssistant(
                        'Hola, quiero consultar por ${item.title} en ${item.city}.'),
                child: Text(item.demo ? 'Ejemplo' : 'Consultar'),
              ),
          ],
        );
        return Container(
          key: key,
          child: wide
              ? Row(
                  children: [
                    Expanded(child: art),
                    const SizedBox(width: 22),
                    Expanded(child: copy),
                  ],
                )
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [art, const SizedBox(height: 16), copy],
                ),
        );
      });

  Widget _buildMoreItems() {
    if (_marketItems.isEmpty) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Aún no hay publicaciones fuera de la Vitrina VIP para mostrar.',
            style: TextStyle(color: Color(0xff617875), height: 1.5),
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            onPressed: () => widget.onCategoryRequest('tiendas'),
            icon: const Icon(Icons.add_business_outlined),
            label: const Text('¿Tienes una tienda? Publica tus productos'),
          ),
        ],
      );
    }
    return LayoutBuilder(builder: (context, constraints) {
      final columns = constraints.maxWidth >= 1000
          ? 4
          : constraints.maxWidth >= 680
              ? 3
              : 2;
      final visibleCount =
          _marketItems.length < (constraints.maxWidth >= 680 ? 12 : 6)
              ? _marketItems.length
              : (constraints.maxWidth >= 680 ? 12 : 6);
      final visible = List.generate(
        visibleCount,
        (index) => _marketItems[(_itemIndex + index) % _marketItems.length],
      );
      return Column(
        children: [
          GridView.count(
            crossAxisCount: columns,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisSpacing: 12,
            mainAxisSpacing: 12,
            childAspectRatio:
                ((constraints.maxWidth - 12 * (columns - 1)) / columns) / 345,
            children: visible.map(_showcaseCard).toList(),
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              _roundCarouselButton(
                icon: Icons.chevron_left,
                label: 'Publicaciones anteriores',
                onPressed: () => setState(() => _itemIndex =
                    (_itemIndex - 1 + _marketItems.length) %
                        _marketItems.length),
              ),
              const SizedBox(width: 8),
              Text(
                '$visibleCount / ${_marketItems.length}',
                style: const TextStyle(color: Color(0xff617875), fontSize: 12),
              ),
              const SizedBox(width: 8),
              _roundCarouselButton(
                icon: Icons.chevron_right,
                label: 'Siguientes publicaciones',
                onPressed: () => setState(
                    () => _itemIndex = (_itemIndex + 1) % _marketItems.length),
                light: true,
              ),
            ],
          ),
          const SizedBox(height: 10),
          Align(
            alignment: Alignment.centerLeft,
            child: OutlinedButton.icon(
              onPressed: () => widget.onCategoryRequest('tiendas'),
              icon: const Icon(Icons.add_business_outlined),
              label: const Text('¿Tienes una tienda? Publica tus productos'),
            ),
          ),
        ],
      );
    });
  }

  Widget _showcaseCard(_ShowcaseItem item) => Card(
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              flex: 5,
              child: Container(
                alignment: Alignment.center,
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Color(0xffd8fff0),
                      Color(0xffa9f1da),
                      Color(0xff73dfc1)
                    ],
                  ),
                ),
                child: item.imageUrl.isNotEmpty
                    ? Image.network(
                        item.imageUrl,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => Text(item.emoji,
                            style: const TextStyle(fontSize: 46)),
                      )
                    : Text(item.emoji, style: const TextStyle(fontSize: 46)),
              ),
            ),
            Expanded(
              flex: 6,
              child: Padding(
                padding: const EdgeInsets.all(11),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.demo
                          ? 'EJEMPLO · ${item.plan.toUpperCase()}'
                          : item.vip
                              ? 'DESTACADO · ${item.plan.toUpperCase()}'
                              : item.plan == 'Gratis'
                                  ? item.type.toUpperCase()
                                  : 'PLAN ${item.plan.toUpperCase()} · ${item.type.toUpperCase()}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: _circulaMintDark,
                        fontSize: 9,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                      ),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      item.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: _circulaDeep,
                        fontWeight: FontWeight.w700,
                        fontSize: 13,
                      ),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      item.price,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Color(0xff0b715f),
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      item.demo
                          ? 'Ejemplo demostrativo · no disponible'
                          : [item.category, item.city]
                              .where((value) => value.isNotEmpty)
                              .join(' · '),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                          color: Color(0xff7c8d86), fontSize: 9),
                    ),
                    const Spacer(),
                    if (item.offerId > 0 && !item.demo)
                      CompraBotones(
                          acciones: _carrito,
                          ofertaId: item.offerId,
                          compacto: true)
                    else
                    SizedBox(
                      height: 32,
                      child: OutlinedButton(
                        onPressed: item.demo
                            ? null
                            : () => widget.onAssistant(
                                'Hola, quiero consultar por ${item.title} en ${item.city}.'),
                        style: const ButtonStyle(
                          padding: const WidgetStatePropertyAll(
                            EdgeInsets.symmetric(horizontal: 4),
                          ),
                          minimumSize: const WidgetStatePropertyAll(Size(0, 32)),
                          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                          textStyle: const WidgetStatePropertyAll(
                            TextStyle(fontSize: 10),
                          ),
                        ),
                        child: Text(item.demo ? 'Ejemplo' : 'Consultar'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      );

  Widget _buildPlans() => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: const Color(0xffb8ecd9)),
              gradient: const LinearGradient(
                colors: [
                  Color(0xffdafcef),
                  Color(0xffc3f5e4),
                  Color(0xffe6fff5)
                ],
              ),
            ),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _Eyebrow('MÁS VISIBILIDAD PARA LO QUE OFRECES'),
                SizedBox(height: 7),
                Text(
                  'Elige cómo quieres circular',
                  style: TextStyle(
                    color: _circulaDeep,
                    fontWeight: FontWeight.w800,
                    fontSize: 24,
                  ),
                ),
                SizedBox(height: 8),
                Text(
                  'Compara los planes CIRCULA. Las publicaciones destacadas priorizan las cuentas con suscripción activa.',
                  style: TextStyle(color: Color(0xff527168), height: 1.5),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          SizedBox(
            height: 306,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _plans.length,
              separatorBuilder: (context, index) => const SizedBox(width: 12),
              itemBuilder: (context, index) => _planCard(_plans[index]),
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Los pagos se gestionan por los medios oficiales de CIRCULA. En el bot podrás elegir Nequi o Daviplata y recibir el QR vigente. Nunca compartas claves ni códigos de seguridad.',
            style:
                TextStyle(color: Color(0xff617875), fontSize: 12, height: 1.5),
          ),
        ],
      );

  Widget _planCard(_PlanSummary plan) => Container(
        width: 246,
        padding: const EdgeInsets.all(17),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: plan.premium
                ? const Color(0xff3ddab3)
                : const Color(0xffd8e9e2),
            width: plan.premium ? 2 : 1,
          ),
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: plan.premium
                ? const [Color(0xffeffff9), Colors.white]
                : const [Colors.white, Color(0xfff8fffb)],
          ),
          boxShadow: [
            BoxShadow(
              color: plan.premium
                  ? const Color(0x260b9875)
                  : const Color(0x0b0b7052),
              blurRadius: plan.premium ? 24 : 12,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              plan.label,
              style: const TextStyle(
                color: _circulaMintDark,
                fontSize: 9,
                fontWeight: FontWeight.w800,
                letterSpacing: 1.1,
              ),
            ),
            const SizedBox(height: 7),
            Text(
              plan.name,
              style: const TextStyle(
                color: _circulaDeep,
                fontSize: 22,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '${plan.price} COP / mes',
              style: const TextStyle(
                color: _circulaMintDark,
                fontWeight: FontWeight.w800,
                fontSize: 19,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Comisión comercial: ${plan.commission}',
              style: const TextStyle(color: Color(0xff62796f), fontSize: 11),
            ),
            const Divider(height: 20),
            Expanded(
              child: ListView(
                physics: const NeverScrollableScrollPhysics(),
                padding: EdgeInsets.zero,
                children: plan.benefits
                    .map(
                      (benefit) => Padding(
                        padding: const EdgeInsets.only(bottom: 9),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(
                              Icons.check_circle_outline,
                              color: _circulaMintDark,
                              size: 16,
                            ),
                            const SizedBox(width: 7),
                            Expanded(
                              child: Text(
                                benefit,
                                style: const TextStyle(
                                  color: Color(0xff557066),
                                  fontSize: 11,
                                  height: 1.35,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    )
                    .toList(),
              ),
            ),
            OutlinedButton.icon(
              onPressed: () => widget.onAssistant(
                'Quiero conocer el plan ${plan.name} y cómo puedo activarlo.',
              ),
              icon: const Icon(Icons.info_outline, size: 16),
              label: const Text('Conocer el plan'),
            ),
          ],
        ),
      );

  Widget _buildCategories() {
    const fallback = <(String, String, String, String, String)>[
      (
        '🛍️',
        'Compra y venta',
        'Comprar, vender o hacer ambas cosas',
        'compra_venta_menu',
        'Publica algo para vender o encuentra productos ofrecidos por otras personas y comercios.'
      ),
      (
        '🔄',
        'Trueques / Permutas',
        'Intercambia productos o bienes',
        'trueque',
        'Propón un intercambio de productos o bienes y cuéntanos qué te gustaría recibir a cambio.'
      ),
      (
        '🎁',
        'Regalado',
        'Regala o solicita recibir artículos',
        'regalado',
        'Ofrece artículos que ya no necesitas o conoce cómo solicitar uno. Para recibir, inicia sesión y revisa los requisitos del plan vigente.'
      ),
      (
        '🔑',
        'Alquileres',
        'Alquila o presta objetos y espacios',
        'alquileres',
        'Alquila objetos (herramientas, equipos, disfraces…) o espacios por días, o publica los tuyos para generar ingresos.'
      ),
      (
        '🍔',
        'Restaurantes',
        'Busca restaurantes y menús',
        'restaurantes',
        'Encuentra restaurantes por ciudad y tipo de comida, consulta sus menús o solicita vincular tu restaurante.'
      ),
      (
        '🏪',
        'Tiendas y Panaderías',
        'Explora comercios cerca de ti',
        'tiendas',
        'Explora tiendas y panaderías por ubicación, o inicia la solicitud para vincular tu negocio y sus productos.'
      ),
      (
        '🛠️',
        'Servicios',
        'Ofrece o busca servicios presenciales y virtuales',
        'servicios',
        'Ofrece o busca servicios presenciales y virtuales: fontanería, carpintería, eventos, catering, internet, asistencia virtual, orientación en salud a distancia y más.'
      ),
      (
        '🏠',
        'Inmuebles',
        'Busca o publica para venta y arriendo',
        'inmuebles',
        'Busca o publica inmuebles para venta o arriendo e indica la ciudad y el tipo de inmueble.'
      ),
      (
        '💼',
        'Empleo',
        'Busca trabajo o encuentra trabajadores',
        'empleo_menu',
        'Encuentra oportunidades de trabajo o registra una necesidad para conectar con personas trabajadoras.'
      ),
      (
        '🚀',
        'Emprendedor / empresa',
        'Conecta tu negocio',
        'empresa',
        'Da visibilidad a tu emprendimiento o empresa y conecta con clientes, proveedores y oportunidades comerciales.'
      ),
      (
        '💡',
        'Otra necesidad / asesor',
        'Cuéntanos qué necesitas',
        'otra',
        'Cuéntanos qué necesitas si no encuentras una categoría adecuada y te orientaremos sobre el siguiente paso.'
      ),
    ];
    const appearance = <String, (String, String, String)>{
      'compra_venta_menu': (
        '🛍️',
        'Comprar, vender o hacer ambas cosas',
        'Publica algo para vender o encuentra productos ofrecidos por otras personas y comercios.'
      ),
      'trueque': (
        '🔄',
        'Intercambia productos o bienes',
        'Propón un intercambio de productos o bienes y cuéntanos qué te gustaría recibir a cambio.'
      ),
      'regalado': (
        '🎁',
        'Regala o solicita recibir artículos',
        'Ofrece artículos que ya no necesitas o conoce cómo solicitar uno. Para recibir, inicia sesión y revisa los requisitos del plan vigente.'
      ),
      'alquileres': (
        '🔑',
        'Alquila o presta objetos y espacios',
        'Alquila objetos (herramientas, equipos, disfraces…) o espacios por días, o publica los tuyos para generar ingresos.'
      ),
      'restaurantes': (
        '🍔',
        'Busca restaurantes y menús',
        'Encuentra restaurantes por ciudad y tipo de comida, consulta sus menús o solicita vincular tu restaurante.'
      ),
      'tiendas': (
        '🏪',
        'Explora comercios cerca de ti',
        'Explora tiendas y panaderías por ubicación, o inicia la solicitud para vincular tu negocio y sus productos.'
      ),
      'servicios': (
        '🛠️',
        'Ofrece o busca servicios presenciales y virtuales',
        'Ofrece o busca servicios presenciales y virtuales: fontanería, carpintería, eventos, catering, internet, asistencia virtual, orientación en salud a distancia y más.'
      ),
      'inmuebles': (
        '🏠',
        'Busca o publica para venta y arriendo',
        'Busca o publica inmuebles para venta o arriendo e indica la ciudad y el tipo de inmueble.'
      ),
      'empleo_menu': (
        '💼',
        'Busca trabajo o encuentra trabajadores',
        'Encuentra oportunidades de trabajo o registra una necesidad para conectar con personas trabajadoras.'
      ),
      'empresa': (
        '🚀',
        'Conecta tu negocio',
        'Da visibilidad a tu emprendimiento o empresa y conecta con clientes, proveedores y oportunidades comerciales.'
      ),
      'otra': (
        '💡',
        'Cuéntanos qué necesitas',
        'Cuéntanos qué necesitas si no encuentras una categoría adecuada y te orientaremos sobre el siguiente paso.'
      ),
    };
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(22),
        color: Colors.white,
        border: Border.all(color: _circulaLine),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _Eyebrow('ELIGE TU OPCIÓN'),
          const SizedBox(height: 5),
          const Text(
            '¿Qué necesitas hoy?',
            style: TextStyle(
              color: _circulaDeep,
              fontSize: 20,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 14),
          FutureBuilder<List<Map<String, dynamic>>>(
            future: _categoryRequest,
            builder: (context, snapshot) {
              final categories = snapshot.hasData
                  ? <(String, String, String, String, String)>[
                      ...snapshot.data!
                          .where((item) => appearance.containsKey(item['id']))
                          .map((item) {
                        final id = item['id'] as String;
                        final style = appearance[id]!;
                        return (
                          style.$1,
                          item['titulo'] as String? ?? id,
                          style.$2,
                          id,
                          style.$3,
                        );
                      }),
                      if (!snapshot.data!
                          .any((item) => item['id'] == 'regalado'))
                        fallback.firstWhere((item) => item.$4 == 'regalado'),
                      if (!snapshot.data!
                          .any((item) => item['id'] == 'alquileres'))
                        fallback.firstWhere((item) => item.$4 == 'alquileres'),
                    ]
                  : fallback;
              return LayoutBuilder(
                builder: (context, constraints) {
                  final columns = constraints.maxWidth >= 760
                      ? 3
                      : constraints.maxWidth >= 430
                          ? 2
                          : 1;
                  final width =
                      (constraints.maxWidth - 12 * (columns - 1)) / columns;
                  return Wrap(
                    spacing: 12,
                    runSpacing: 12,
                    children: [
                      for (final category in categories)
                        SizedBox(
                          width: width,
                          child: Tooltip(
                            message: category.$5,
                            waitDuration: const Duration(milliseconds: 450),
                            preferBelow: false,
                            child: InkWell(
                              borderRadius: BorderRadius.circular(16),
                              onTap: () =>
                                  widget.onCategoryRequest(category.$4),
                              child: Container(
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(16),
                                  color: const Color(0xfff8fffb),
                                  border: Border.all(color: _circulaLine),
                                ),
                                child: Row(
                                  children: [
                                    Text(category.$1,
                                        style: const TextStyle(fontSize: 25)),
                                    const SizedBox(width: 11),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(category.$2,
                                              style: const TextStyle(
                                                color: _circulaDeep,
                                                fontWeight: FontWeight.w700,
                                              )),
                                          const SizedBox(height: 3),
                                          Text(category.$3,
                                              style: const TextStyle(
                                                color: Color(0xff617875),
                                                fontSize: 12,
                                              )),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  );
                },
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildRestaurants() => Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(22),
          gradient: const LinearGradient(
            colors: [Color(0xffeafff6), Color(0xffe2f8f0), Color(0xffeffff8)],
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const _Eyebrow('SABORES CERCA DE TI'),
            const SizedBox(height: 5),
            const Text(
              'Restaurantes CIRCULA',
              style: TextStyle(
                color: _circulaDeep,
                fontSize: 22,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Busca restaurantes y consulta sus menús publicados. Puedes pedir información o registrar tu restaurante desde la app.',
              style: TextStyle(color: Color(0xff617875), height: 1.5),
            ),
            const SizedBox(height: 12),
            FilledButton.icon(
              onPressed: widget.onBrowseRestaurants,
              icon: const Icon(Icons.restaurant_menu),
              label: const Text('Ver catálogo de restaurantes'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: widget.onRegisterRestaurant,
              icon: const Icon(Icons.add_business_outlined),
              label: const Text('Registrar mi restaurante'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () => widget.onCategoryRequest('restaurante_pedido'),
              icon: const Icon(Icons.delivery_dining),
              label: const Text('Consultar o pedir comida'),
            ),
          ],
        ),
      );

  Widget _buildStores() => Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(22),
          color: Colors.white,
          border: Border.all(color: _circulaLine),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const _Eyebrow('TIENDAS Y PANADERÍAS'),
            const SizedBox(height: 5),
            const Text(
              'Productos aprobados cerca de ti',
              style: TextStyle(
                color: _circulaDeep,
                fontSize: 20,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Consulta el pedido mínimo, el domicilio y las calificaciones. El pago se realiza directamente a la tienda; CIRCULA no cobra comisión por la venta.',
              style: TextStyle(color: Color(0xff617875), height: 1.5),
            ),
            const SizedBox(height: 12),
            FilledButton.tonalIcon(
              onPressed: widget.onBrowseStores,
              icon: const Icon(Icons.storefront_outlined),
              label: const Text('Ver catálogo de tiendas'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () => widget.onCategoryRequest('tiendas_registro'),
              icon: const Icon(Icons.add_business_outlined),
              label: const Text('Solicitar vinculación de mi tienda'),
            ),
          ],
        ),
      );

  Widget _buildAssistantBanner() => Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(24),
          color: _circulaDeep,
          boxShadow: const [
            BoxShadow(
              color: Color(0x2e0b6756),
              blurRadius: 24,
              offset: Offset(0, 10),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 52,
                  height: 52,
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: RadialGradient(
                      colors: [Color(0xff63edcd), Color(0xff12a78b)],
                    ),
                  ),
                  child: const Icon(Icons.auto_awesome, color: Colors.white),
                ),
                const SizedBox(width: 14),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _Eyebrow('SIEMPRE HAY UNA FORMA DE EMPEZAR', light: true),
                      SizedBox(height: 4),
                      Text(
                        '¿Tienes una pregunta?',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            const Text(
              'El asistente de CIRCULA puede orientarte y ayudarte a encontrar el siguiente paso.',
              style: TextStyle(color: Color(0xffc8ddda), height: 1.5),
            ),
            const SizedBox(height: 12),
            FilledButton.tonalIcon(
              onPressed: () => widget.onAssistant(null),
              icon: const Icon(Icons.chat_outlined),
              label: const Text('Conversar ahora'),
            ),
          ],
        ),
      );

  Widget _buildAccountInvite() => Container(
        padding: const EdgeInsets.all(19),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(22),
          border: Border.all(color: const Color(0xffa9ecd7)),
          gradient: const LinearGradient(
            colors: [Color(0xffedfff7), Color(0xffdcf8ed)],
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const _Eyebrow('TU ESPACIO EN CIRCULA'),
            const SizedBox(height: 5),
            const Text(
              'Regístrate o entra a tu cuenta',
              style: TextStyle(
                color: _circulaDeep,
                fontWeight: FontWeight.w800,
                fontSize: 19,
              ),
            ),
            const SizedBox(height: 7),
            const Text(
              'Tu perfil, tus solicitudes y tu estado de verificación estarán vinculados a tu cuenta CIRCULA.',
              style: TextStyle(color: Color(0xff617875), height: 1.5),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                FilledButton.icon(
                  onPressed: widget.onAccount,
                  icon: const Icon(Icons.person_add_alt_1),
                  label: const Text('Entrar, vincular mi código o crear cuenta'),
                ),
              ],
            ),
          ],
        ),
      );

  Widget _sectionHeading(String eyebrow, String title, String subtitle) =>
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _Eyebrow(eyebrow),
          const SizedBox(height: 4),
          Text(
            title,
            style: const TextStyle(
              color: _circulaDeep,
              fontSize: 22,
              fontWeight: FontWeight.w800,
            ),
          ),
          Text(
            subtitle,
            style: const TextStyle(color: Color(0xff617875), fontSize: 12),
          ),
        ],
      );

  Widget _roundCarouselButton({
    required IconData icon,
    required String label,
    required VoidCallback onPressed,
    bool light = false,
  }) =>
      IconButton(
        onPressed: onPressed,
        tooltip: label,
        style: IconButton.styleFrom(
          backgroundColor: light ? Colors.white : const Color(0xffc3ffec),
          foregroundColor: _circulaMintDark,
          side: BorderSide(
            color: light ? const Color(0xffc6e9dd) : const Color(0xffa6efdb),
          ),
          fixedSize: const Size(36, 36),
          minimumSize: const Size(36, 36),
          padding: EdgeInsets.zero,
          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        ),
        icon: Icon(icon, size: 19),
      );
}

class _Eyebrow extends StatelessWidget {
  const _Eyebrow(this.text, {this.light = false});

  final String text;
  final bool light;

  @override
  Widget build(BuildContext context) => Text(
        text,
        style: TextStyle(
          color: light ? const Color(0xff78f0d2) : _circulaMintDark,
          fontSize: 9,
          fontWeight: FontWeight.w800,
          letterSpacing: 1.25,
        ),
      );
}

class _FloatingTag extends StatelessWidget {
  const _FloatingTag(this.emoji, this.label);

  final String emoji;
  final String label;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(13),
          border: Border.all(color: const Color(0xffcbf3e6)),
          boxShadow: const [
            BoxShadow(color: Color(0x21008f70), blurRadius: 15),
          ],
        ),
        child: Text(
          '$emoji $label',
          style: const TextStyle(
            color: _circulaDeep,
            fontSize: 11,
            fontWeight: FontWeight.w700,
          ),
        ),
      );
}

class _ShowcaseItem {
  const _ShowcaseItem({
    required this.title,
    required this.type,
    required this.category,
    required this.city,
    required this.description,
    required this.price,
    required this.plan,
    required this.emoji,
    this.vip = false,
    this.imageUrl = '',
    this.demo = false,
    this.offerId = 0,
  });

  final int offerId;
  final String title;
  final String type;
  final String category;
  final String city;
  final String description;
  final String price;
  final String plan;
  final String emoji;
  final bool vip;
  final String imageUrl;
  final bool demo;
}

class _PlanSummary {
  const _PlanSummary(
    this.name,
    this.price,
    this.commission,
    this.label,
    this.benefits, {
    this.premium = false,
  });

  final String name;
  final String price;
  final String commission;
  final String label;
  final List<String> benefits;
  final bool premium;
}

class TestProfilesPage extends StatefulWidget {
  const TestProfilesPage({super.key});

  @override
  State<TestProfilesPage> createState() => _TestProfilesPageState();
}

class _TestProfilesPageState extends State<TestProfilesPage> {
  late final Future<List<Map<String, dynamic>>> _profiles =
      _loadSyntheticProfiles();
  String _selectedCategory = 'Todas';

  static const _categoryNames = <String, String>{
    'comprar': 'Comprar',
    'vender': 'Vender',
    'tiendas': 'Tiendas y Panaderías',
    'trueque': 'Trueques / Permutas',
    'restaurantes': 'Restaurantes',
    'servicios': 'Servicios',
    'inmuebles': 'Inmuebles',
    'empleo': 'Buscar trabajo',
    'trabajadores': 'Buscar trabajadores',
    'empresa': 'Emprendedor / empresa',
    'ambos': 'Comprar y vender',
    'otra': 'Otra necesidad',
  };

  Future<List<Map<String, dynamic>>> _loadSyntheticProfiles() async {
    final json = await rootBundle.loadString(
      'assets/testing/perfiles_sinteticos.json',
    );
    final data = jsonDecode(json) as Map<String, dynamic>;
    if (data['solo_para_pruebas'] != true) {
      throw const FormatException('El archivo de perfiles no es de prueba.');
    }
    return (data['perfiles'] as List<dynamic>).cast<Map<String, dynamic>>();
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<Map<String, dynamic>>>(
      future: _profiles,
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          return const Center(
            child: Text('No se pudieron cargar los perfiles de prueba.'),
          );
        }
        if (!snapshot.hasData) {
          return const Center(child: CircularProgressIndicator());
        }

        final profiles = snapshot.data!;
        final categories = profiles
            .map((profile) => profile['opcion_menu'] as String)
            .toSet()
            .toList();
        final visibleProfiles = _selectedCategory == 'Todas'
            ? profiles
            : profiles
                .where(
                  (profile) => profile['opcion_menu'] == _selectedCategory,
                )
                .toList();

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Zona de pruebas',
                    style: Theme.of(context).textTheme.headlineSmall,
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Perfiles ficticios: no escriben en el bot ni en datos reales.',
                  ),
                  const SizedBox(height: 8),
                  Text(
                      '${profiles.length} perfiles · ${categories.length} categorías'),
                ],
              ),
            ),
            SizedBox(
              height: 48,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  _categoryChip('Todas'),
                  ...categories.map(_categoryChip),
                ],
              ),
            ),
            Expanded(
              child: ListView.builder(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                itemCount: visibleProfiles.length,
                itemBuilder: (context, index) {
                  final profile = visibleProfiles[index];
                  final category = profile['opcion_menu'] as String;
                  return Card(
                    child: ListTile(
                      leading: const CircleAvatar(
                        backgroundColor: Color(0xffd9f5eb),
                        child: Icon(
                          Icons.person_outline,
                          color: _circulaMintDark,
                        ),
                      ),
                      title: Text(profile['nombre'] as String),
                      subtitle: Text(
                        '${_categoryNames[category]} · Plan ${profile['plan']}',
                      ),
                      trailing: Text(profile['id'] as String),
                      onTap: () => _showProfile(context, profile),
                    ),
                  );
                },
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _categoryChip(String category) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4),
        child: ChoiceChip(
          label: Text(
            category == 'Todas'
                ? category
                : _categoryNames[category] ?? category,
          ),
          selected: _selectedCategory == category,
          onSelected: (_) => setState(() => _selectedCategory = category),
        ),
      );

  void _showProfile(
    BuildContext context,
    Map<String, dynamic> profile,
  ) {
    final category = profile['opcion_menu'] as String;
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(profile['nombre'] as String),
        content: Text(
          'ID: ${profile['id']}\n'
          'Categoría: ${_categoryNames[category]}\n'
          'Plan: ${profile['plan']}\n\n'
          'Perfil ficticio. Esta ficha no inicia un flujo ni envía mensajes.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cerrar'),
          ),
        ],
      ),
    );
  }
}

class RegaladoPage extends StatelessWidget {
  const RegaladoPage({required this.onExplore, super.key});

  final VoidCallback onExplore;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            gradient: const LinearGradient(
              colors: [Color(0xffe5fff4), Color(0xfff8fffb)],
            ),
            border: Border.all(color: _circulaLine),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _Eyebrow('DALE OTRA VUELTA'),
              const SizedBox(height: 6),
              Text(
                'Lo que ya no necesitas puede ser justo lo que alguien busca.',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      color: _circulaDeep,
                      fontWeight: FontWeight.w800,
                    ),
              ),
              const SizedBox(height: 10),
              const Text(
                'Ofrece artículos para regalar o conoce las opciones para solicitar uno. '
                'Para recibir, inicia sesión y revisa los requisitos del plan vigente.',
              ),
              const SizedBox(height: 16),
              FilledButton.icon(
                onPressed: onExplore,
                icon: const Icon(Icons.card_giftcard_outlined),
                label: const Text('Ver opciones de Regalado'),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class RestaurantCatalog extends StatefulWidget {
  const RestaurantCatalog({
    required this.api,
    this.onRegisterRestaurant,
    super.key,
  });

  final ApiClient api;
  final VoidCallback? onRegisterRestaurant;

  @override
  State<RestaurantCatalog> createState() => _RestaurantCatalogState();
}

class _RestaurantCatalogState extends State<RestaurantCatalog> {
  final _zone = TextEditingController();
  Map<String, dynamic>? _selectedMunicipality;
  String _category = '';
  late Future<Map<String, dynamic>> _catalog;

  @override
  void initState() {
    super.initState();
    _catalog = _load();
  }

  @override
  void dispose() {
    _zone.dispose();
    super.dispose();
  }

  Future<Map<String, dynamic>> _load() => widget.api.getRestaurantCatalog(
        city: _selectedMunicipality?['etiqueta'] as String? ?? '',
        municipalityCode: _selectedMunicipality?['codigo'] as String? ?? '',
        category: _category,
        zone: _zone.text,
      );

  void _filter() {
    setState(() {
      _catalog = _load();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
          child: Column(
            children: [
              if (widget.onRegisterRestaurant != null)
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton.icon(
                    onPressed: widget.onRegisterRestaurant,
                    icon: const Icon(Icons.storefront_outlined),
                    label: const Text('Soy restaurante / vincular negocio'),
                  ),
                ),
              MunicipalityAutocomplete(
                api: widget.api,
                label: 'Filtrar por municipio o ciudad',
                onChanged: (municipality) {
                  setState(() {
                    _selectedMunicipality = municipality;
                    if (municipality != null) _catalog = _load();
                  });
                },
              ),
              const SizedBox(height: 8),
              FutureBuilder<Map<String, dynamic>>(
                future: _catalog,
                builder: (context, snapshot) {
                  final categories =
                      (snapshot.data?['categories'] as List<dynamic>? ?? [])
                          .whereType<Map<String, dynamic>>()
                          .toList();
                  return DropdownButtonFormField<String>(
                    initialValue: _category,
                    decoration: InputDecoration(
                      labelText: 'Tipo de restaurante',
                      prefixIcon: const Icon(Icons.restaurant_menu),
                      helperText: snapshot.hasError
                          ? 'No se pudieron cargar los tipos de restaurante.'
                          : snapshot.hasData
                              ? null
                              : 'Cargando tipos de restaurante…',
                    ),
                    items: [
                      const DropdownMenuItem(
                        value: '',
                        child: Text('Todos los tipos'),
                      ),
                      ...categories.map((category) => DropdownMenuItem(
                            value: category['slug'] as String,
                            child: Text(
                              '${category['emoji'] ?? ''} ${category['nombre'] ?? ''}'
                                  .trim(),
                            ),
                          )),
                    ],
                    onChanged: snapshot.hasData
                        ? (value) => setState(() {
                              _category = value ?? '';
                              _catalog = _load();
                            })
                        : null,
                  );
                },
              ),
              const SizedBox(height: 8),
              TextField(
                controller: _zone,
                textInputAction: TextInputAction.search,
                onSubmitted: (_) => _filter(),
                decoration: const InputDecoration(
                  labelText: 'Filtrar por barrio o zona',
                  prefixIcon: Icon(Icons.location_on_outlined),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: FutureBuilder<Map<String, dynamic>>(
            future: _catalog,
            builder: (context, snapshot) {
              if (snapshot.connectionState == ConnectionState.waiting) {
                return const Center(child: CircularProgressIndicator());
              }
              if (snapshot.hasError) {
                return _ErrorState(
                  message: 'No se pudo cargar el catálogo. Comprueba la API.',
                  onRetry: _filter,
                );
              }
              final data = snapshot.data!;
              final restaurants = (data['items'] as List<dynamic>? ?? [])
                  .whereType<Map<String, dynamic>>()
                  .map(Restaurant.fromJson)
                  .toList();
              return Column(
                children: [
                  Expanded(
                    child: restaurants.isEmpty
                        ? const Center(
                            child: Text('No encontramos restaurantes.'))
                        : ListView.builder(
                            padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
                            itemCount: restaurants.length,
                            itemBuilder: (context, index) {
                              final restaurant = restaurants[index];
                              return Card(
                                child: ListTile(
                                  leading: restaurant.logoUrl.isEmpty
                                      ? const CircleAvatar(
                                          backgroundColor: Colors.white,
                                          child: Icon(Icons.restaurant),
                                        )
                                      : ClipRRect(
                                          borderRadius:
                                              BorderRadius.circular(12),
                                          child: Image.network(
                                            widget.api.chatAssetUrl(
                                                restaurant.logoUrl),
                                            width: 48,
                                            height: 48,
                                            fit: BoxFit.cover,
                                            errorBuilder: (_, __, ___) =>
                                                const CircleAvatar(
                                              backgroundColor: Colors.white,
                                              child: Icon(Icons.restaurant),
                                            ),
                                          ),
                                        ),
                                  title: Text(restaurant.name),
                                  subtitle: Text(
                                    [
                                      restaurant.category,
                                      restaurant.city,
                                      restaurant.zone,
                                    ]
                                        .where((item) => item.isNotEmpty)
                                        .join(' · '),
                                  ),
                                  trailing: const Icon(Icons.chevron_right),
                                  onTap: () => Navigator.of(context).push(
                                    MaterialPageRoute<void>(
                                      builder: (_) => RestaurantMenuPage(
                                        api: widget.api,
                                        restaurant: restaurant,
                                      ),
                                    ),
                                  ),
                                ),
                              );
                            },
                          ),
                  ),
                ],
              );
            },
          ),
        ),
      ],
    );
  }
}

class RestaurantMenuPage extends StatelessWidget {
  const RestaurantMenuPage({
    required this.api,
    required this.restaurant,
    super.key,
  });

  final ApiClient api;
  final Restaurant restaurant;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(restaurant.name)),
      body: FutureBuilder<Map<String, dynamic>>(
        future: api.get('/restaurantes/${restaurant.id}/menu'),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return const Center(child: Text('No se pudo cargar el menú.'));
          }
          final categories = snapshot.data!['categorias'] as List<dynamic>? ??
              snapshot.data!['categories'] as List<dynamic>? ??
              [];
          if (categories.isEmpty) {
            return const Center(
                child: Text('Este restaurante aún no tiene menú.'));
          }
          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                restaurant.city,
                style: Theme.of(context).textTheme.titleMedium,
              ),
              if (restaurant.description.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(restaurant.description),
                ),
              if (restaurant.hours.isNotEmpty)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(Icons.schedule),
                  title: Text(restaurant.hours),
                ),
              if (restaurant.delivery.isNotEmpty)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(Icons.delivery_dining),
                  title: Text(restaurant.delivery),
                ),
              const SizedBox(height: 8),
              for (final rawCategory in categories)
                _MenuCategory(
                  api: api,
                  category: rawCategory as Map<String, dynamic>,
                ),
            ],
          );
        },
      ),
    );
  }
}

class _MenuCategory extends StatelessWidget {
  const _MenuCategory({required this.api, required this.category});

  final ApiClient api;
  final Map<String, dynamic> category;

  @override
  Widget build(BuildContext context) {
    final products = category['productos'] as List<dynamic>? ??
        category['products'] as List<dynamic>? ??
        const <dynamic>[];
    final cover = category['portada_url'] as String? ??
        category['cover_url'] as String? ??
        '';
    return Card(
      child: ExpansionTile(
        title: Text(
          category['nombre'] as String? ??
              category['name'] as String? ??
              'Menú',
        ),
        children: [
          if (cover.isNotEmpty)
            Image.network(
              api.chatAssetUrl(cover),
              height: 150,
              width: double.infinity,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => const SizedBox.shrink(),
            ),
          if (products.isEmpty)
            const ListTile(title: Text('Sin productos disponibles.')),
          for (final rawProduct in products)
            _MenuProduct(
              api: api,
              product: rawProduct as Map<String, dynamic>,
            ),
        ],
      ),
    );
  }
}

class _MenuProduct extends StatelessWidget {
  const _MenuProduct({required this.api, required this.product});

  final ApiClient api;
  final Map<String, dynamic> product;

  @override
  Widget build(BuildContext context) {
    final priceValue = product['precio_cop'] ?? product['price_cop'];
    final price =
        priceValue is int ? priceValue : int.tryParse('$priceValue') ?? 0;
    final photo =
        product['foto_url'] as String? ?? product['photo_url'] as String? ?? '';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (photo.isNotEmpty)
          Image.network(
            api.chatAssetUrl(photo),
            height: 180,
            fit: BoxFit.cover,
            errorBuilder: (_, __, ___) => const SizedBox.shrink(),
          ),
        ListTile(
          title: Text(
            product['nombre'] as String? ??
                product['name'] as String? ??
                'Producto',
          ),
          subtitle: Text(
            product['descripcion'] as String? ??
                product['description'] as String? ??
                '',
          ),
          trailing: Text('\$${_formatPrice(price)} COP'),
        ),
      ],
    );
  }

  String _formatPrice(int amount) => amount.toString().replaceAllMapped(
        RegExp(r'\B(?=(\d{3})+(?!\d))'),
        (match) => '.',
      );
}

class StoreCatalogPage extends StatefulWidget {
  const StoreCatalogPage({
    required this.api,
    required this.onConsultProduct,
    required this.onOrderProduct,
    required this.onRegisterStore,
    super.key,
  });

  final ApiClient api;
  final ValueChanged<Map<String, dynamic>> onConsultProduct;
  final ValueChanged<Map<String, dynamic>> onOrderProduct;
  final VoidCallback onRegisterStore;

  @override
  State<StoreCatalogPage> createState() => _StoreCatalogPageState();
}

class _StoreCatalogPageState extends State<StoreCatalogPage> {
  final _type = TextEditingController();
  final _zone = TextEditingController();
  Map<String, dynamic>? _selectedMunicipality;
  List<Map<String, dynamic>> _items = const [];
  String? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _type.dispose();
    _zone.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final response = await widget.api.getStoreCatalog(
        city: _selectedMunicipality?['etiqueta'] as String? ?? '',
        municipalityCode: _selectedMunicipality?['codigo'] as String? ?? '',
        type: _type.text,
        zone: _zone.text,
      );
      final rawItems = response['items'];
      if (rawItems is! List) {
        throw const FormatException('Respuesta inválida del catálogo.');
      }
      final items =
          rawItems.whereType<Map<String, dynamic>>().toList(growable: false);
      if (!mounted) return;
      setState(() {
        _items = items;
        _loading = false;
      });
    } on Exception catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error is ApiException
            ? error.message
            : 'No pudimos cargar el catálogo. Inténtalo de nuevo.';
        _loading = false;
      });
    }
  }

  String _text(Map<String, dynamic> item, String key) =>
      item[key] as String? ?? '';

  String _money(Object? value) {
    final amount = int.tryParse('$value') ?? 0;
    final formatted = amount.toString().replaceAllMapped(
          RegExp(r'\B(?=(\d{3})+(?!\d))'),
          (match) => '.',
        );
    return '\$$formatted COP';
  }

  Widget _productCard(Map<String, dynamic> item) {
    final productId = item['producto_id'] as int?;
    final deliveryIncluded = _text(item, 'domicilio_cobro') == 'incluido';
    final delivery = deliveryIncluded
        ? 'Domicilio incluido'
        : 'Domicilio: ${_money(item['domicilio_valor_cop'])}';
    final minimumOrder = _money(item['pedido_minimo_cop']);
    final rating = item['calificacion'];
    final reviewCount = int.tryParse('${item['num_calificaciones']}') ?? 0;
    final ratingText = rating == null || reviewCount == 0
        ? 'Aún sin calificaciones'
        : '⭐ $rating · $reviewCount calificaciones';
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (productId != null)
            Image.network(
              widget.api.storeProductPhotoUrl(productId),
              height: 170,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => const SizedBox(
                height: 170,
                child: Icon(Icons.image_not_supported_outlined, size: 38),
              ),
            ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _text(item, 'producto'),
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 4),
                Text(
                  '${_text(item, 'tienda')} · ${_text(item, 'tipo_negocio')}',
                ),
                Text([
                  _text(item, 'ciudad'),
                  _text(item, 'zona'),
                  _text(item, 'cobertura'),
                ].where((part) => part.isNotEmpty).join(' · ')),
                const SizedBox(height: 8),
                Text(
                  '${_text(item, 'descripcion')} · ${_text(item, 'gramaje')}',
                ),
                const SizedBox(height: 4),
                Text(
                  _money(item['precio_cop']),
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
                Text(delivery),
                Text('Pedido mínimo: $minimumOrder'),
                Text(ratingText),
                const SizedBox(height: 4),
                const Text(
                    'El pago se hace directamente a la tienda; CIRCULA no cobra comisión por la venta.'),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    OutlinedButton.icon(
                      onPressed: productId == null
                          ? null
                          : () => widget.onConsultProduct(item),
                      icon: const Icon(Icons.chat_bubble_outline, size: 18),
                      label: const Text('Consultar'),
                    ),
                    FilledButton.icon(
                      onPressed: productId == null
                          ? null
                          : () => widget.onOrderProduct(item),
                      icon: const Icon(Icons.shopping_cart_outlined, size: 18),
                      label: const Text('Pedir'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Tiendas y Panaderías')),
        body: ListView(
          padding: const EdgeInsets.all(18),
          children: [
            Text(
              'Productos esenciales cerca de ti',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 6),
            const Text(
              'Solo se muestran tiendas y productos aprobados. El pago se realiza directamente a la tienda; CIRCULA no procesa pagos.',
            ),
            const SizedBox(height: 16),
            OutlinedButton.icon(
              onPressed: widget.onRegisterStore,
              icon: const Icon(Icons.storefront_outlined),
              label: const Text('Soy tienda / registrar mi negocio'),
            ),
            const SizedBox(height: 8),
            MunicipalityAutocomplete(
              api: widget.api,
              label: 'Filtrar por municipio o ciudad',
              onChanged: (municipality) => setState(() {
                _selectedMunicipality = municipality;
              }),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _type,
              decoration: const InputDecoration(
                labelText: 'Tipo de negocio',
                hintText: 'Panadería, tienda de barrio…',
              ),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _zone,
              decoration: const InputDecoration(
                labelText: 'Barrio, conjunto o zona',
                hintText: 'Opcional',
              ),
            ),
            const SizedBox(height: 10),
            FilledButton.icon(
              onPressed: _loading ? null : _load,
              icon: const Icon(Icons.search),
              label: const Text('Buscar productos'),
            ),
            const SizedBox(height: 14),
            if (_loading)
              const Center(child: CircularProgressIndicator())
            else if (_error != null)
              Text(_error!, style: const TextStyle(color: Colors.red))
            else if (_items.isEmpty)
              const Text('No encontramos productos aprobados con esos filtros.')
            else
              ..._items.map(_productCard),
          ],
        ),
      );
}

class AssistantPage extends StatefulWidget {
  const AssistantPage({
    required this.api,
    this.initialPrompt,
    this.initialAction,
    this.sessionStore = const SecureChatTokenStore(),
    this.accountTokenStore,
    this.bindingStore,
    super.key,
  });

  final ApiClient api;
  final String? initialPrompt;
  final String? initialAction;
  final AuthTokenStore sessionStore;
  final AuthTokenStore? accountTokenStore;
  final ChatBindingStore? bindingStore;

  @override
  State<AssistantPage> createState() => _AssistantPageState();
}

class _AssistantPageState extends State<AssistantPage> {
  final _text = TextEditingController();
  final _scroll = ScrollController();
  final List<
      ({
        String text,
        bool fromUser,
        List<List<Map<String, String>>> buttons,
        Map<String, dynamic>? attachment,
      })> _messages = [];
  bool _sending = false;
  bool _sessionReady = false;
  String? _sessionError;
  String? _sessionToken;
  int _lastEventId = 0;
  Timer? _poller;
  bool _initialActionSent = false;

  Future<String?> _askPhotoCaption() async {
    final controller = TextEditingController();
    try {
      return await showDialog<String>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Añadir pie de foto'),
          content: TextField(
            controller: controller,
            autofocus: true,
            maxLines: 3,
            decoration: const InputDecoration(
              hintText: 'Ej.: Arroz Diana | 500 g | 3.200',
              labelText: 'Detalles del producto (opcional)',
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Cancelar'),
            ),
            FilledButton(
              onPressed: () =>
                  Navigator.pop(dialogContext, controller.text.trim()),
              child: const Text('Continuar'),
            ),
          ],
        ),
      );
    } finally {
      controller.dispose();
    }
  }

  @override
  void initState() {
    super.initState();
    _text.text = widget.initialPrompt ?? '';
    _initializeConversation();
  }

  Future<void> _initializeConversation() async {
    try {
      final accountToken = await widget.accountTokenStore?.read();
      final accountCode = accountToken == null || accountToken.isEmpty
          ? ''
          : await widget.api.authenticatedAccountCode(accountToken) ?? '';
      var token = await widget.sessionStore.read();
      final bindingStore = widget.bindingStore;
      if (token != null &&
          bindingStore != null &&
          await bindingStore.read() != accountCode) {
        await widget.sessionStore.delete();
        token = null;
      }
      if (token == null) {
        final result =
            await widget.api.createChatSession(accountToken: accountToken);
        token = result['token'] as String?;
        if (token == null || token.isEmpty) {
          throw const FormatException(
            'El servidor no devolvió una sesión de chat.',
          );
        }
        await widget.sessionStore.write(token);
        await bindingStore?.write(accountCode);
      }
      if (!mounted) return;
      setState(() {
        _sessionToken = token;
        _sessionReady = true;
      });
      await _refreshMessages();
      if (!mounted) return;
      final action = widget.initialAction;
      if (action != null && !_initialActionSent) {
        _initialActionSent = true;
        await _send(action, 'boton', action.startsWith('tienda_consultar') ? 'Consultar por CIRCULA' : 'Abrir en el asistente');
      } else if (_messages.isEmpty) {
        await _send('/start', 'texto', null, false);
      }
      if (!mounted) return;
      _poller = Timer.periodic(
        const Duration(seconds: 4),
        (_) => _refreshMessages(),
      );
    } catch (error) {
      if (!mounted) return;
      setState(() => _sessionError = error is ApiException
          ? error.message
          : 'El asistente no está disponible ahora. Inténtalo más tarde.');
    }
  }

  @override
  void dispose() {
    _text.dispose();
    _scroll.dispose();
    _poller?.cancel();
    super.dispose();
  }

  Future<void> _refreshMessages() async {
    final token = _sessionToken;
    if (token == null) return;
    try {
      final result = await widget.api.getChatEvents(token, _lastEventId);
      if (!mounted) return;
      _appendServerEvents(result['eventos']);
      if (_sessionError != null) setState(() => _sessionError = null);
    } catch (error) {
      if (!mounted) return;
      if (error is ApiException && error.statusCode == 401) {
        await widget.sessionStore.delete();
        _poller?.cancel();
        setState(() {
          _sessionToken = null;
          _sessionReady = false;
          _sessionError =
              'La conversación venció. Vuelve a abrir el asistente.';
        });
        return;
      }
      debugPrint('No se pudieron actualizar los mensajes del bot: $error');
      setState(() => _sessionError = error is ApiException
          ? error.message
          : 'El asistente no está disponible ahora. Inténtalo más tarde.');
    }
  }

  void _appendServerEvents(Object? rawEvents) {
    if (rawEvents is! List) return;
    final events = <({
      int id,
      String text,
      List<List<Map<String, String>>> buttons,
      Map<String, dynamic>? attachment,
    })>[];
    for (final raw in rawEvents.whereType<Map<String, dynamic>>()) {
      final id = raw['id'];
      final text = raw['texto'];
      final attachment = raw['archivo'];
      if (id is! int || id <= _lastEventId) {
        continue;
      }
      final rows = <List<Map<String, String>>>[];
      final rawRows = raw['botones'];
      if (rawRows is List) {
        for (final rawRow in rawRows.whereType<List>()) {
          final row = rawRow
              .whereType<Map<String, dynamic>>()
              .where((button) =>
                  (button['id'] is String || button['url'] is String) &&
                  button['titulo'] is String)
              .map((button) => {
                    if (button['id'] is String) 'id': button['id']! as String,
                    if (button['url'] is String)
                      'url': button['url']! as String,
                    'titulo': button['titulo']! as String,
                  })
              .toList(growable: false);
          if (row.isNotEmpty) rows.add(row);
        }
      }
      events.add((
        id: id,
        text: text is String && text.isNotEmpty
            ? text
            : attachment is Map<String, dynamic>
                ? attachment['nombre'] as String? ?? 'Archivo de CIRCULA'
                : '',
        buttons: rows,
        attachment: attachment is Map<String, dynamic> ? attachment : null,
      ));
    }
    if (events.isEmpty) return;
    setState(() {
      for (final event in events) {
        _messages.add((
          text: event.text,
          fromUser: false,
          buttons: event.buttons,
          attachment: event.attachment,
        ));
        _lastEventId = event.id;
      }
    });
  }

  Future<void> _send([
    String? action,
    String type = 'texto',
    String? displayText,
    bool showUserMessage = true,
  ]) async {
    final value = action ?? _text.text.trim();
    final text = displayText ?? value;
    final token = _sessionToken;
    if (value.isEmpty || _sending || !_sessionReady || token == null) {
      return;
    }
    if (type == 'texto' && action == null) _text.clear();
    setState(() {
      _sending = true;
      if (showUserMessage) {
        _messages.add((
          text: text,
          fromUser: true,
          buttons: const [],
          attachment: null,
        ));
      }
    });
    try {
      final result = await widget.api.sendChatEntry(token, type, value);
      if (!mounted) return;
      _appendServerEvents(result['eventos']);
      if (mounted) setState(() => _sessionError = null);
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _sessionError = error is ApiException
            ? error.message
            : 'El asistente no está disponible ahora. Inténtalo más tarde.';
      });
    } finally {
      if (mounted) {
        setState(() => _sending = false);
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (_scroll.hasClients) {
            _scroll.animateTo(
              _scroll.position.maxScrollExtent,
              duration: const Duration(milliseconds: 250),
              curve: Curves.easeOut,
            );
          }
        });
      }
    }
  }

  Future<void> _saveChatAttachment(
    Map<String, dynamic> attachment,
  ) async {
    final id = attachment['id'];
    final name = attachment['nombre'];
    final token = _sessionToken;
    if (id is! String || token == null) return;
    try {
      final bytes = await widget.api.downloadChatFile(token, id);
      await FilePicker.saveFile(
        fileName: name is String && name.isNotEmpty ? name : 'archivo',
        bytes: bytes,
        mimeType: attachment['mime'] as String? ?? 'application/octet-stream',
      );
    } catch (error) {
      if (mounted) {
        setState(() {
          _sessionError = error is ApiException
              ? error.message
              : 'No se pudo guardar el archivo. Inténtalo de nuevo.';
        });
      }
    }
  }

  Future<void> _sendLocation() async {
    final token = _sessionToken;
    if (_sending || !_sessionReady || token == null) return;
    setState(() {
      _sending = true;
      _sessionError = null;
    });
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        throw const FormatException(
            'Activa la ubicación del dispositivo o continúa sin GPS.');
      }
      if (!kIsWeb) {
        var permission = await Geolocator.checkPermission();
        if (permission == LocationPermission.denied) {
          permission = await Geolocator.requestPermission();
        }
        if (permission == LocationPermission.denied ||
            permission == LocationPermission.deniedForever) {
          throw const FormatException(
              'No hay permiso para usar la ubicación. Puedes continuar sin GPS.');
        }
      }
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 20),
        ),
      );
      final result = await widget.api.sendChatLocation(
        token,
        position.latitude,
        position.longitude,
      );
      if (!mounted) return;
      setState(() {
        _messages.add((
          text: '📍 Ubicación enviada',
          fromUser: true,
          buttons: const [],
          attachment: null,
        ));
      });
      _appendServerEvents(result['eventos']);
    } on FormatException catch (error) {
      if (mounted) setState(() => _sessionError = error.message);
    } on ApiException catch (error) {
      if (mounted) setState(() => _sessionError = error.message);
    } on Exception {
      if (mounted) {
        setState(() => _sessionError =
            'No se pudo obtener o enviar la ubicación. Inténtalo otra vez o continúa sin GPS.');
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _sendFile() async {
    if (_sending || !_sessionReady || _sessionToken == null) return;
    try {
      final file = await FilePicker.pickFile();
      if (file == null) return;
      final bytes = await file.readAsBytes();
      if (bytes.isEmpty) {
        throw const FormatException('No se pudo leer el archivo seleccionado.');
      }
      if (bytes.length > 10 * 1024 * 1024) {
        throw const FormatException('El archivo supera el límite de 10 MB.');
      }
      final extension = (file.extension ?? '').toLowerCase();
      final imageExtensions = {'jpg', 'jpeg', 'png', 'webp'};
      final videoExtensions = {'mp4', 'mov', 'webm', '3gp'};
      final type = imageExtensions.contains(extension)
          ? 'foto'
          : videoExtensions.contains(extension)
              ? 'video'
              : 'documento';
      final caption = type == 'foto' ? await _askPhotoCaption() : '';
      if (caption == null) return;
      final mime = switch (extension) {
        'jpg' || 'jpeg' => 'image/jpeg',
        'png' => 'image/png',
        'webp' => 'image/webp',
        'mp4' => 'video/mp4',
        'mov' => 'video/quicktime',
        'webm' => 'video/webm',
        'pdf' => 'application/pdf',
        _ => 'application/octet-stream',
      };
      setState(() {
        _sending = true;
        _messages.add((
          text: '📎 ${file.name}${caption.isEmpty ? '' : '\n$caption'}',
          fromUser: true,
          buttons: const [],
          attachment: null,
        ));
      });
      final result = await widget.api.sendChatFile(
        _sessionToken!,
        type,
        file.name,
        mime,
        bytes,
        caption,
      );
      if (mounted) {
        _appendServerEvents(result['eventos']);
        setState(() => _sessionError = null);
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _sessionError = error is ApiException
              ? error.message
              : error is FormatException
                  ? error.message
                  : 'No se pudo enviar el archivo. Inténtalo de nuevo.';
        });
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _openExternalLink(String value) async {
    final uri = Uri.tryParse(value);
    if (uri == null || !{'https', 'http'}.contains(uri.scheme)) {
      setState(() => _sessionError = 'El enlace del botón no es válido.');
      return;
    }
    try {
      if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
        throw StateError('No se pudo abrir el enlace.');
      }
    } catch (_) {
      if (mounted) {
        setState(() => _sessionError = 'No se pudo abrir el enlace.');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Expanded(
          child: Container(
            margin: const EdgeInsets.fromLTRB(16, 16, 16, 4),
            decoration: BoxDecoration(
              color: const Color(0xfff6faf8),
              border: Border.all(color: _circulaLine),
              borderRadius: BorderRadius.circular(15),
            ),
            child: ListView.builder(
              controller: _scroll,
              padding: const EdgeInsets.all(16),
              itemCount: _messages.length,
              itemBuilder: (context, index) {
                final message = _messages[index];
                return Align(
                  alignment: message.fromUser
                      ? Alignment.centerRight
                      : Alignment.centerLeft,
                  child: Container(
                    constraints: const BoxConstraints(maxWidth: 420),
                    margin: const EdgeInsets.only(bottom: 11),
                    padding: const EdgeInsets.all(13),
                    decoration: BoxDecoration(
                      color: message.fromUser
                          ? const Color(0xffd6f5e9)
                          : Colors.white,
                      border: message.fromUser
                          ? null
                          : Border.all(color: _circulaLine),
                      borderRadius: BorderRadius.only(
                        topLeft: const Radius.circular(15),
                        topRight: const Radius.circular(15),
                        bottomLeft: Radius.circular(message.fromUser ? 15 : 4),
                        bottomRight: Radius.circular(message.fromUser ? 4 : 15),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text.rich(TextSpan(
                            children: _telegramTextSpans(message.text))),
                        if (message.attachment case final attachment?)
                          TextButton.icon(
                            onPressed: _sending
                                ? null
                                : () => _saveChatAttachment(attachment),
                            icon: const Icon(Icons.download_outlined),
                            label: Text(
                              attachment['mime']
                                          ?.toString()
                                          .startsWith('image/') ==
                                      true
                                  ? 'Guardar imagen'
                                  : 'Guardar archivo',
                            ),
                          ),
                        for (final row in message.buttons) ...[
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 7,
                            runSpacing: 7,
                            children: [
                              for (final button in row)
                                OutlinedButton(
                                  onPressed: _sending
                                      ? null
                                      : button['url'] != null
                                          ? () => _openExternalLink(
                                                button['url']!,
                                              )
                                          : button['id'] == 'entrega_compartir'
                                              ? _sendLocation
                                              : () => _send(
                                                    button['id'],
                                                    'boton',
                                                    button['titulo'],
                                                  ),
                                  child: Text(button['titulo']!),
                                ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
            child: Row(
              children: [
                IconButton(
                  onPressed: _sending || !_sessionReady ? null : _sendFile,
                  icon: const Icon(Icons.attach_file),
                  tooltip: 'Adjuntar foto, video o documento',
                ),
                Expanded(
                  child: TextField(
                    controller: _text,
                    minLines: 1,
                    maxLines: 4,
                    maxLength: 1200,
                    onSubmitted: (_) => _send(),
                    decoration: const InputDecoration(
                      hintText: 'Escribe tu mensaje',
                      counterText: '',
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton.filled(
                  onPressed: _sending || !_sessionReady ? null : _send,
                  icon: _sending
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.send),
                  tooltip: 'Enviar',
                ),
              ],
            ),
          ),
        ),
        if (_sessionError != null)
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
            child: Text(
              _sessionError!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ),
      ],
    );
  }
}

class _ErrorState extends StatelessWidget {
  const _ErrorState({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(message, textAlign: TextAlign.center),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: onRetry,
                child: const Text('Reintentar'),
              ),
            ],
          ),
        ),
      );
}
