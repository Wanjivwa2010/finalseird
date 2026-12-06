export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) }
  }

  try {
    const { plan, cycle, amount, currency, userEmail, userId } = JSON.parse(event.body || '{}')
    if (!plan || !amount) {
      return {
        statusCode: 400,
        body: JSON.stringify({ success: false, error: 'Missing plan or transaction amount.' }),
      }
    }

    const txId = `TX-CARD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        transactionId: txId,
        status: 'authorized',
        message: 'Payment approved by gateway.',
        details: {
          plan,
          cycle,
          amount,
          currency: currency || 'ZMW',
          userEmail,
          userId,
          timestamp: new Date().toISOString(),
        },
      }),
    }
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ success: false, error: err?.message || 'Payment processor exception.' }),
    }
  }
}
