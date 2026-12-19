const { prisma } = require("../config/db");
const bcrypt = require("bcryptjs");
const redis = require("../config/redis");
const emailQueue = require("../queues/email.queue");

const {
  createAccessToken,
  createRefreshToken,
  getRefreshKey
} = require("../utils/token");

// REGISTER
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    ) {
      return res.status(400).json({
        message: "Invalid registration details"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existingUser) {
      return res.status(409).json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    });

    // ADD WELCOME EMAIL JOB
    try {
      await emailQueue.add(
        "welcome-email",
        {
          name: user.name,
          email: user.email
        },
        {
          jobId: `welcome-${user.id}`,
          attempts: 3,
          backoff: {
            type: "exponential",
            delay: 3000
          },
          removeOnComplete: {
            age: 86400,
            count: 1000
          }
        }
      );

      console.log("Welcome email job queued");

    } catch (error) {
      console.error("Failed to enqueue welcome email");
    }

    return res.status(201).json({
      message: "Registration successful",
      user
    });

  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "User already exists"
      });
    }

    return res.status(500).json({
      message: "Internal server error"
    });
  }
};

// LOGIN
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !password ||
      Buffer.byteLength(password) > 72
    ) {
      return res.status(400).json({
        message: "Invalid login details"
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase()
      }
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    const token = createAccessToken(user.id);

    const refreshToken = await createRefreshToken(user.id);

    return res.status(200).json({
      message: "Login successful",
      token,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    return res.status(500).json({
      message: "Internal server error"
    });
  }
};

// REFRESH TOKEN
const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body || {};

    if (
      typeof refreshToken !== "string" ||
      !/^[a-f0-9]{64}$/.test(refreshToken)
    ) {
      return res.status(400).json({
        message: "Invalid refresh token"
      });
    }

    const userId = await redis.getdel(
      getRefreshKey(refreshToken)
    );

    if (!userId) {
      return res.status(401).json({
        message: "Invalid or expired refresh token"
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(401).json({
        message: "User not found"
      });
    }

    const token = createAccessToken(userId);

    const newRefreshToken = await createRefreshToken(userId);

    return res.status(200).json({
      token,
      refreshToken: newRefreshToken
    });

  } catch (error) {
    return res.status(500).json({
      message: "Internal server error"
    });
  }
};

// LOGOUT
const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body || {};

    if (
      typeof refreshToken !== "string" ||
      !/^[a-f0-9]{64}$/.test(refreshToken)
    ) {
      return res.status(400).json({
        message: "Invalid refresh token"
      });
    }

    await redis.del(getRefreshKey(refreshToken));

    return res.status(200).json({
      message: "Logout successful"
    });

  } catch (error) {
    return res.status(500).json({
      message: "Internal server error"
    });
  }
};

module.exports = {
  register,
  login,
  refresh,
  logout
};