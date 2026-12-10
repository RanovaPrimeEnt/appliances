import 'dart:convert';
import 'dart:io';

class CatalogApi {
  static const projectUrl = 'https://igaerssbzobutlwvjfwt.supabase.co';
  static const publishableKey = 'sb_publishable_NMzJFpXOIJMEH3LW50Cs9g_Otc6tlYr';
  Future<List<Map<String,dynamic>>> read(String table, Map<String,String> filters) async {
    final uri = Uri.parse(projectUrl).replace(path: '/rest/v1/$table', queryParameters: filters);
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 10);
    try {
      final request = await client.getUrl(uri).timeout(const Duration(seconds: 12));
      request.followRedirects = false;
      request.headers.set('apikey', publishableKey);
      request.headers.set('accept', 'application/json');
      final response = await request.close().timeout(const Duration(seconds: 12));
      if (response.statusCode != 200) throw HttpException('Catalog request failed');
      final body = await response.transform(utf8.decoder).join().timeout(const Duration(seconds: 15));
      return (jsonDecode(body) as List).cast<Map<String,dynamic>>();
    } finally { client.close(force: true); }
  }
  Future<Map<String,dynamic>> load() async {
    final rows = await Future.wait([
      read('ranova_seller_products', {'select':'id,store_id,name,category,short_description,description,price,currency,primary_image_url,stock_quantity,stock_status,product_status','product_status':'eq.active','order':'created_at.desc','limit':'240'}),
      read('ranova_seller_stores', {'select':'id,store_name,store_status','store_status':'eq.active','order':'updated_at.desc','limit':'60'}),
    ]);
    return {'products':rows[0],'stores':rows[1]};
  }
}
