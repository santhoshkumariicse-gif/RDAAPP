const { prisma } = require('../config/database');
const crypto = require('crypto');
const socketService = require('../services/socketService');
const { serializeBooking, bookingInclude } = require('../utils/booking');

const Razorpay = require('razorpay');

const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
const razorpay = razorpayKeyId && razorpayKeySecret
  ? new Razorpay({ key_id: razorpayKeyId, key_secret: razorpayKeySecret })
  : null;

const loadBookingWithRelations = (bookingId) =>
  prisma.booking.findUnique({
    where: { id: bookingId },
    include: bookingInclude,
  });

exports.createCheckoutSession = async (req, res, next) => {
  try {
    if (!razorpay) {
      return res.status(503).json({ success: false, message: 'Razorpay is not configured' });
    }

    const { amount, bookingId, currency = 'INR' } = req.body;
    let amountToCharge = Number(amount);

    if (bookingId) {
      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { owner: { select: { userId: true } } },
      });

      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
      }

      if (req.user?.role !== 'admin' && booking.owner?.userId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'You are not allowed to pay for this booking' });
      }

      amountToCharge = Number(booking.totalAmount ?? booking.agreedRate);
    }

    if (!Number.isFinite(amountToCharge) || amountToCharge <= 0) {
      return res.status(400).json({ success: false, message: 'Amount is required' });
    }

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const paymentLink = await razorpay.paymentLink.create({
      amount: Math.round(amountToCharge * 100),
      currency: String(currency || 'INR').toUpperCase(),
      description: `Lorry Booking Payment${bookingId ? ` ID: ${bookingId}` : ''}`,
      customer: {
        email: req.user?.email || undefined,
      },
      notify: {
        sms: false,
        email: !!req.user?.email,
      },
      reminder_enable: false,
      callback_url: `${clientUrl}/payment-success`,
      callback_method: 'get',
      notes: {
        bookingId: bookingId ? bookingId.toString() : 'N/A',
        userId: req.user ? req.user.id.toString() : 'N/A',
      },
    });

    res.status(200).json({
      success: true,
      url: paymentLink.short_url,
      paymentLinkId: paymentLink.id,
    });
  } catch (error) {
    console.error('Razorpay error:', error);
    next(error);
  }
};

exports.handleWebhook = async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers['x-razorpay-signature'];

  if (!secret || !signature) {
    return res.status(400).json({ success: false, message: 'Missing secret or signature' });
  }

  const body = JSON.stringify(req.body);
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex');

  if (expectedSignature !== signature) {
    return res.status(400).json({ success: false, message: 'Invalid signature' });
  }

  const event = req.body.event;
  const payload = req.body.payload;

  try {
    if (event === 'payment_link.paid') {
      const paymentLink = payload.payment_link.entity;
      const { bookingId, userId } = paymentLink.notes;

      if (bookingId && bookingId !== 'N/A') {
        const booking = await prisma.booking.findUnique({
          where: { id: bookingId },
          include: { 
            owner: { include: { user: true } },
            driver: { include: { user: true } }
          }
        });

        if (booking) {
          // Update booking and owner wallet in a transaction
          await prisma.$transaction(async (tx) => {
            // Update booking status
            await tx.booking.update({
              where: { id: bookingId },
              data: { 
                status: 'confirmed',
                paymentId: paymentLink.id
              }
            });

            // Upsert wallet if not exists
            const ownerWallet = await tx.wallet.upsert({
              where: { userId: booking.owner.userId },
              update: { 
                balance: { 
                  // If recording a debit, we subtract from balance
                  // However, if this is an EXTERNAL payment being recorded, 
                  // we might just be logging it. Assuming debit means wallet deduction:
                  decrement: booking.totalAmount 
                } 
              },
              create: { 
                userId: booking.owner.userId, 
                balance: -booking.totalAmount, // Initialize with negative balance if first time? Or 0 and then decrement.
                currency: booking.currency || 'INR'
              }
            });

            // Record transaction
            await tx.transaction.create({
              data: {
                walletId: ownerWallet.id,
                type: 'debit',
                amount: booking.totalAmount,
                description: `Payment for Booking ${bookingId}`,
                reference: bookingId,
                referenceModel: 'Booking',
                balanceAfter: ownerWallet.balance
              }
            });
          });

          // Notify parties (use fresh data)
          const updatedBooking = await loadBookingWithRelations(bookingId);
          socketService.notifyUser(booking.owner.userId, 'payment_confirmed', serializeBooking(updatedBooking));
          socketService.notifyUser(booking.driver.userId, 'booking_confirmed', serializeBooking(updatedBooking));
        }
      }
    }

    res.status(200).json({ status: 'ok' });
  } catch (err) {
    console.error('Webhook processing error:', err);
    res.status(500).json({ status: 'error' });
  }
};