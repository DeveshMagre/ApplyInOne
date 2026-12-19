const CircuitBreaker = require("opossum");

const verifyUser = async (token) => {
  const response = await fetch(
    `${process.env.AUTH_SERVICE_URL}/api/auth/profile`,
    {
      headers: {
        Authorization: token
      },
      signal: AbortSignal.timeout(4500)
    }
  );

  if (response.status === 401) {
    return { status: 401 };
  }

  if (response.status === 429) {
    return { status: 429 };
  }

  if (!response.ok) {
    throw new Error("Auth service unavailable");
  }

  const user = await response.json();

  return {
    status: 200,
    user
  };
};

const authBreaker = new CircuitBreaker(verifyUser, {
  timeout: 5000,
  errorThresholdPercentage: 50,
  resetTimeout: 10000,
  volumeThreshold: 3,
  rollingCountTimeout: 30000
});

authBreaker.on("open", () => {
  console.log("Circuit Breaker: OPEN");
});

authBreaker.on("halfOpen", () => {
  console.log("Circuit Breaker: HALF-OPEN");
});

authBreaker.on("close", () => {
  console.log("Circuit Breaker: CLOSED");
});

module.exports = authBreaker;