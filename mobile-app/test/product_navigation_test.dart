import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ranova_marketplace/main.dart';

void main() {
  test('product parsing preserves ID and currency', () {
    final p = Product.fromJson({'id': 'p1', 'name': 'Test product', 'price': '12.50', 'currency': 'GHS'});
    expect(p.id, 'p1');
    expect(p.priceLabel, 'GHS 12.50');
  });
  testWidgets('native product card opens details', (tester) async {
    await tester.pumpWidget(const RanovaApp());
    await tester.pumpAndSettle();
    final card = find.byWidgetPredicate((w) => w is InkWell && w.key is ValueKey && (w.key as ValueKey).value.toString().startsWith('product-'));
    expect(card, findsWidgets);
    await tester.tap(card.first);
    await tester.pumpAndSettle();
    expect(find.text('Product details'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.text('RANOVA Live Market'), findsOneWidget);
  });
}
