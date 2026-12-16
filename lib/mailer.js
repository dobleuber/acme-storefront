'use strict';
// Order confirmation emails. Without SMTP_URL in .env, messages are only
// built (jsonTransport), never sent.
const nodemailer = require('nodemailer');

const transport = process.env.SMTP_URL
  ? nodemailer.createTransport(process.env.SMTP_URL)
  : nodemailer.createTransport({ jsonTransport: true });

function orderConfirmation(to, orderId) {
  return transport.sendMail({
    from: 'shop@acme.example',
    to,
    subject: `Order ${orderId} confirmed`,
    text: `Thanks for your order ${orderId}.`,
  });
}

module.exports = { orderConfirmation };
