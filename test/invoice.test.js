'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: order #1001, mixed 5% and 12% items without a coupon',
    order: {
      id: 1001,
      coupon: '',
      items: [
        { name: 'Rice', price: 400, qty: 1, hsn: '1006', gstRate: 5 },
        { name: 'Ghee', price: 210, qty: 1, hsn: '0405', gstRate: 12 }
      ]
    },
    expectedInvoice: { subtotal: 610, discount: 0, tax: 45.2, cgst: 22.6, sgst: 22.6, total: 655.2, rates: [5, 12] },
    expectedCheckout: { subtotal: 610, discount: 0, tax: 45.2, total: 655.2 },
    looksWrong: 'no'
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1002, SAVE10 coupon',
    order: {
      id: 1002,
      coupon: 'SAVE10',
      items: [
        { name: 'Rice', price: 600, qty: 1, hsn: '1006', gstRate: 5 },
        { name: 'Tea', price: 420, qty: 1, hsn: '0902', gstRate: 18 }
      ]
    },
    expectedInvoice: { subtotal: 1020, discount: 102, tax: 95.04, cgst: 47.52, sgst: 47.52, total: 1013.04, rates: [5, 18] },
    expectedCheckout: { subtotal: 1020, discount: 102, tax: 95.04, total: 1013.04 },
    looksWrong: 'no'
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1004, SAVE10 on ₹2,240 with the ₹150 cap',
    order: {
      id: 1004,
      coupon: 'SAVE10',
      items: [
        { name: 'Groundnut oil', price: 1120, qty: 2, hsn: '1508', gstRate: 5 }
      ]
    },
    expectedInvoice: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5, rates: [5] },
    expectedCheckout: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 },
    looksWrong: 'no'
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1008, all 18% items without a coupon',
    order: {
      id: 1008,
      coupon: '',
      items: [
        { name: 'Tea', price: 190, qty: 1, hsn: '0902', gstRate: 18 },
        { name: 'Coffee', price: 310, qty: 1, hsn: '0901', gstRate: 18 }
      ]
    },
    expectedInvoice: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590, rates: [18, 18] },
    expectedCheckout: { subtotal: 500, discount: 0, tax: 90, total: 590 },
    looksWrong: 'no'
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const invoiceFigures = invoice.computeInvoiceFigures(scenario.order);
    const checkoutFigures = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual(
      {
        subtotal: invoiceFigures.subtotal,
        discount: invoiceFigures.discount,
        tax: invoiceFigures.tax,
        cgst: invoiceFigures.cgst,
        sgst: invoiceFigures.sgst,
        total: invoiceFigures.total,
        rates: invoiceFigures.rows.map(row => row.gstPercent)
      },
      scenario.expectedInvoice
    );
    assert.deepEqual(
      {
        subtotal: checkoutFigures.subtotal,
        discount: checkoutFigures.discount,
        tax: checkoutFigures.tax,
        total: checkoutFigures.total
      },
      scenario.expectedCheckout
    );
  });
}

test('EXPECTED BEHAVIOUR: invoice figures match checkout for orders #1001, #1002, #1004, and #1008', () => {
  for (const scenario of cases) {
    const invoiceFigures = invoice.computeInvoiceFigures(scenario.order);
    const checkoutFigures = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.equal(invoiceFigures.subtotal, checkoutFigures.subtotal, scenario.name + ' subtotal');
    assert.equal(invoiceFigures.discount, checkoutFigures.discount, scenario.name + ' discount');
    assert.equal(invoiceFigures.tax, checkoutFigures.tax, scenario.name + ' GST');
    assert.equal(invoiceFigures.cgst, checkoutFigures.cgst, scenario.name + ' CGST');
    assert.equal(invoiceFigures.sgst, checkoutFigures.sgst, scenario.name + ' SGST');
    assert.equal(invoiceFigures.total, checkoutFigures.total, scenario.name + ' total');
    assert.deepEqual(
      invoiceFigures.rows.map(row => ({ gstPercent: row.gstPercent, lineTax: row.lineTax })),
      checkoutFigures.lines.map(line => ({ gstPercent: line.gstPercent, lineTax: line.tax })),
      scenario.name + ' per-line GST'
    );
  }
});
