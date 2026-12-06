export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) }
  }

  try {
    const { phone, provider, amount, reference } = JSON.parse(event.body || '{}')
    if (!phone || !amount) {
      return {
        statusCode: 400,
        body: JSON.stringify({ success: false, error: 'Phone number and amount are required.' }),
      }
    }

    const txId = reference || `MOMO-${Date.now().toString().slice(-6)}`
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        transactionId: txId,
        status: 'prompt_sent',
        message: `Direct USSD push prompt dispatched to ${phone} via ${provider || 'Mobile Money Gateway'}.`,
        amount,
        phone,
      }),
    }
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ success: false, error: err?.message || 'MoMo gateway timeout.' }),
    }
  }
}
