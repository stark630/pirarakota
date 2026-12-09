// ORDERS - you update this file when an order moves along, then upload it again.
// One line per order. Use ONLY the order number and its status (no names, emails or addresses),
// because anyone can open this file in their browser.
//
// status must be one of:
//   'placed'     - we got your order
//   'packed'     - packed and ready for the courier
//   'shipped'    - handed to the courier
//   'out'        - out for delivery
//   'delivered'  - delivered
//
// date     = last update (YYYY-MM-DD)
// courier  = optional, e.g. 'The Courier Guy'
// tracking = optional courier waybill number
// note     = optional short message shown to the customer

const ORDERS = {
    // Add one line per order, for example:
    // 'PK-123456': { status: 'shipped', date: '2026-12-08', courier: 'The Courier Guy', tracking: 'TCG0000000', note: 'Should arrive in 2-3 working days.' }
};
