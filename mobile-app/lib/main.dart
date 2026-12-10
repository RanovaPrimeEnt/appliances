import 'dart:convert';
import 'catalog_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

void main() => runApp(const RanovaApp());

class Product {
  final String id, name, category, description, image, currency, storeId;
  final num? price;
  final String stockStatus;
  const Product({required this.id, required this.name, required this.category,
    required this.description, required this.image, required this.currency,
    required this.storeId, required this.price, this.stockStatus = ''});
  factory Product.fromJson(Map<String, dynamic> j) => Product(
    id: j['id'].toString(), name: j['name']?.toString() ?? 'Product',
    category: j['category']?.toString() ?? '',
    description: (j['description'] ?? j['short_description'] ?? '').toString(),
    image: j['primary_image_url']?.toString() ?? '',
    currency: j['currency']?.toString() ?? 'GHS',
    storeId: j['store_id']?.toString() ?? '',
    price: num.tryParse(j['price'].toString()), stockStatus: j['stock_status']?.toString() ?? '');
  String get priceLabel => price == null ? 'Ask for price' : '$currency ${price!.toStringAsFixed(2)}';
}

class Catalog {
  final List<Product> products;
  final Map<String, String> stores;
  final bool live;
  const Catalog(this.products, this.stores, {this.live = false});
  static Future<Catalog> load() async {
    Map<String,dynamic> data;
    var live = false;
    try { data = await CatalogApi().load(); live = true; }
    catch (_) { data = jsonDecode(await rootBundle.loadString('assets/catalog.json')) as Map<String,dynamic>; }
    return Catalog(
      (data['products'] as List).cast<Map<String,dynamic>>()
        .where((p) => p['product_status'] == 'active')
        .map(Product.fromJson).toList(),
      {for (final s in (data['stores'] as List).cast<Map<String,dynamic>>())
        s['id'].toString(): s['store_name'].toString()}, live: live);
  }
}

class RanovaApp extends StatelessWidget {
  const RanovaApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'RANOVA Live Market',
    theme: ThemeData(useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF176B61)),
      scaffoldBackgroundColor: const Color(0xFFF8F7FC)),
    home: const Marketplace());
}

class Marketplace extends StatefulWidget {
  const Marketplace({super.key});
  @override
  State<Marketplace> createState() => _MarketplaceState();
}

class _MarketplaceState extends State<Marketplace> {
  late Future<Catalog> catalog = Catalog.load();
  String query = '';
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('RANOVA Live Market')),
    body: SafeArea(child: Column(children: [
      FutureBuilder<Catalog>(future: catalog, builder: (context, snapshot) => Padding(padding: const EdgeInsets.all(12), child: Row(children: [Expanded(child: Text(snapshot.data?.live == true ? 'Live catalog • Refresh for latest prices' : 'Preview catalog • Prices and availability are not live')), IconButton(tooltip: 'Refresh catalog', onPressed: () => setState(() => catalog = Catalog.load()), icon: const Icon(Icons.refresh))]))),
      Padding(padding: const EdgeInsets.symmetric(horizontal: 16),
        child: TextField(onChanged: (value) => setState(() => query = value.trim().toLowerCase()),
          decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Search products', border: OutlineInputBorder()))),
      Expanded(child: FutureBuilder<Catalog>(future: catalog, builder: (context, snapshot) {
        if (snapshot.hasError) return Center(child: TextButton(onPressed: () => setState(() => catalog = Catalog.load()), child: const Text('Catalog unavailable. Retry')));
        if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
        final data = snapshot.data!;
        final items = data.products.where((p) => '${p.name} ${p.category}'.toLowerCase().contains(query)).toList();
        if (items.isEmpty) return const Center(child: Text('No products found'));
        return GridView.builder(padding: const EdgeInsets.all(12),
          gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(maxCrossAxisExtent: 240, mainAxisExtent: 255, crossAxisSpacing: 10, mainAxisSpacing: 10),
          itemCount: items.length, itemBuilder: (context, index) {
            final p = items[index];
            return Card(clipBehavior: Clip.antiAlias, child: InkWell(
              key: ValueKey('product-${p.id}'),
              onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => ProductDetails(product: p, store: data.stores[p.storeId] ?? 'RANOVA seller', live: data.live))),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Expanded(child: ProductImage(url: p.image)),
                Padding(padding: const EdgeInsets.all(10), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(p.name, maxLines: 2, overflow: TextOverflow.ellipsis),
                  Text(p.priceLabel, style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF176B61))),
                ])),
              ])));
          });
      })),
    ])));
}

class ProductImage extends StatelessWidget {
  final String url;
  const ProductImage({super.key, required this.url});
  @override
  Widget build(BuildContext context) {
    const placeholder = Center(child: Icon(Icons.image_not_supported_outlined, size: 40));
    final uri = Uri.tryParse(url);
    if (uri == null || uri.scheme != 'https' || uri.host.isEmpty) return placeholder;
    return Image.network(url, width: double.infinity, fit: BoxFit.contain,
      errorBuilder: (_, __, ___) => placeholder);
  }
}

class ProductDetails extends StatelessWidget {
  final Product product;
  final String store;
  final bool live;
  const ProductDetails({super.key, required this.product, required this.store, this.live = false});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Product details')),
    body: SafeArea(child: ListView(padding: const EdgeInsets.all(16), children: [
      SizedBox(height: 300, child: ProductImage(url: product.image)),
      const SizedBox(height: 16),
      Text(product.name, style: Theme.of(context).textTheme.headlineSmall),
      Text(product.priceLabel, style: Theme.of(context).textTheme.titleLarge),
      Text(store),
      Text(product.category),
      Text(live && product.stockStatus.isNotEmpty ? product.stockStatus.replaceAll('_', ' ') : 'Availability not verified'),
      const Divider(),
      Text(product.description.isEmpty ? 'No description available' : product.description),
      const SizedBox(height: 20),
      Text(live ? 'Live catalog. Checkout is not connected yet.' : 'Preview only. Live checkout is not connected yet.'),
    ])));
}
