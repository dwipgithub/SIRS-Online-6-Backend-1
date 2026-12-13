import { users, users_sso, insert, show } from "../models/UserModel.js";
import axios from "axios";
import crypto from "crypto";
import bcrypt from "bcrypt";
import jsonWebToken from "jsonwebtoken";
import Joi from "joi";
import passwordValidator from "password-validator";
import { Sequelize } from "sequelize";
import {
  BATAS_WAKTU,
  catatGagalLuar,
  jenisGagalLuar,
} from "../config/AksesLuar.js";

// Cek token SSO ke server SSO dengan batas waktu.
// Hasil: { email } bila berhasil, atau { status, message } untuk dikirim
// ke pengguna (detail teknis ditulis ke log, bukan ke pengguna).
const cekTokenSSO = async (urlDasar, token, layanan) => {
  const mulai = Date.now();
  try {
    const response = await axios.get(urlDasar, {
      params: { value: token, serviceProviderId: "UfXjipowQNdlVoeU3lpE" },
      timeout: BATAS_WAKTU.SSO,
    });
    const email = response.data && response.data.data && response.data.data.email;
    if (!email) {
      console.error(`[${layanan}] jawaban SSO tanpa email (${Date.now() - mulai} ms)`);
      return {
        status: 401,
        message: "Sesi login SSO tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
      };
    }
    return { email };
  } catch (error) {
    catatGagalLuar(layanan, error, mulai);
    const jenis = jenisGagalLuar(error);
    if (jenis === "timeout") {
      return {
        status: 504,
        message: "Server SSO tidak merespons. Silakan coba beberapa saat lagi.",
      };
    }
    if (jenis === "koneksi") {
      return {
        status: 502,
        message: "Tidak dapat terhubung ke server SSO. Silakan coba beberapa saat lagi.",
      };
    }
    // SSO menjawab dengan status error
    if (error.response.status >= 500) {
      return {
        status: 502,
        message: "Server SSO sedang bermasalah. Silakan coba beberapa saat lagi.",
      };
    }
    return {
      status: 401,
      message: "Sesi login SSO tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
    };
  }
};

// Cookie hanya lewat HTTPS. Untuk server staging yang masih HTTP biasa,
// isi COOKIE_SECURE=false di .env (bila tidak, browser menolak cookie login).
const COOKIE_SECURE = process.env.COOKIE_SECURE !== "false";
const Op = Sequelize.Op;

export const getUser = (req, res) => {
  users_sso
    .findAll({
      attributes: [
        "id",
        "nama",
        "email",
        "password",
        "created_at",
        "modified_at",
      ],
    })
    .then((results) => {
      res.status(200).send({
        status: true,
        message: "data found",
        data: results,
      });
    })
    .catch((err) => {
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    });
};

export const showUser = (req, res) => {
  show(req, (err, results) => {
    if (err) {
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    }

    const message = results.length ? "data found" : "data not found";
    const data = results.length ? results[0] : null;

    res.status(200).send({
      status: true,
      message: message,
      data: data,
    });
  });
};

// const reCaptchaToken = async (req) => {
//     const reCaptchaSecretKey = process.env.GOOGLE_RECAPTCHA_SECRET_KEY
//     try {
//         return await  axios.post(`https://www.google.com/recaptcha/api/siteverify?secret=6Le2kKUmAAAAADk8Pw4Rt35YLph2lx0uxYxPBkfX&response=${req}`)
//     } catch (error) {
//         console.error(error)
//     }
// }

// Login manual (email + password) melalui halaman /login.
// Password dicek di tabel users. Sesi (refresh token, payload, CSRF) dibuat
// dari baris users_sso dengan email yang sama, karena /apisirs6v2/token
// memvalidasi sesi berdasarkan id di users_sso.
export const login = async (req, res) => {
    const schema = Joi.object({
        userName: Joi.string()
            .required(),
        password: Joi.string()
            .required(),
        // reCaptchaToken:Joi.string()
        //     .required()
    })

    const { error, value } =  schema.validate(req.body)
    
    if (error) {
        res.status(404).send({
            status: false,
            message: error.details[0].message
        })
        return
    }

    users.findAll({
        attributes: ['id','nama','email','password', 'satker_id', 'jenis_user_id','created_at', 'modified_at'],
        where: {
            email: req.body.userName,
            jenis_user_id: 4
        }
    })
    .then((results) => {
        if (!results.length) {
            res.status(404).send({
                status: false,
                message: 'email not found'
            })
            return
        }
        bcrypt.compare(req.body.password, results[0].password, (error, compareResult) => {
            if (compareResult == false) {
                res.status(404).send({
                    status: false,
                    message: 'wrong password'
                })
                return
            }
            const payloadObject = {
                id: results[0].id,
                nama: results[0].nama,
                email: results[0].email,
                rsId: results[0].rs_id,
                jenisUserId: results[0].jenis_user_id
            }

            const accessToken = jsonWebToken.sign(payloadObject, process.env.ACCESS_TOKEN_SECRET, {expiresIn: process.env.ACCESS_TOKEN_EXPIRESIN})
            jsonWebToken.verify(accessToken, process.env.ACCESS_TOKEN_SECRET, (err, result) => {
                const refreshToken = jsonWebToken.sign(payloadObject, process.env.REFRESH_TOKEN_SECRET, {expiresIn: process.env.REFRESH_TOKEN_EXPIRESIN})
                users.update({refresh_token: refreshToken},{
                    where: {
                        id: results[0].id
                    }
                })
                .then(() => {
                    res.cookie('refreshToken', refreshToken, {
                        httpOnly: true,
                        // maxAge: 24 * 60 * 60 * 1000
                        maxAge: 1000 * 60 * 60 * 24
                    })
                    res.status(201).send({
                        status: true,
                        message: "access token created",
                        data: {
                            name: results[0].nama,
                            access_token: accessToken
                        }
                    })
                })
                .catch((err) => {
                    res.status(404).send({
                        status: false,
                        message: err
                    })
                    return
                })
            })
        })
    })
    .catch((err) => {
        res.status(404).send({
            status: false,
            message: err
        })
        return
    })
}

export const loginSSO = async (req, res) => {
  const token = req.query.token;
  try {
    // Server SSO internal (pengembangan): http://192.168.50.86/sso/v1/token
    const sso = await cekTokenSSO(
      "https://akun-yankes.kemkes.go.id/sso/v1/token",
      token,
      "SSO"
    );
    if (!sso.email) {
      res.status(sso.status).send({ status: false, message: sso.message });
      return;
    }
    const email_sso = sso.email;

    users_sso
      .findAll({
        attributes: [
          "id",
          "nama",
          "email",
          "password",
          "rs_id",
          "jenis_user_id",
          "created_at",
          "modified_at",
        ],
        where: {
          email: email_sso,
          is_active: 1,
        },
      })
      .then((results) => {
        if (!results.length) {
          res.status(404).send({
            status: false,
            message: "email not found",
          });
          return;
        }
        const payloadObject = {
          id: results[0].id,
          nama: results[0].nama,
          email: results[0].email,
          satKerId: results[0].rs_id,
          jenisUserId: results[0].jenis_user_id,
        };
        const payloadObjectRefreshToken = {
          id: results[0].id,
        };
        const accessToken = jsonWebToken.sign(
          payloadObject,
          process.env.ACCESS_TOKEN_SECRET,
          { expiresIn: process.env.ACCESS_TOKEN_EXPIRESIN }
        );
        jsonWebToken.verify(
          accessToken,
          process.env.ACCESS_TOKEN_SECRET,
          (err, result) => {
            const refreshToken = jsonWebToken.sign(
              payloadObjectRefreshToken,
              process.env.REFRESH_TOKEN_SECRET,
              { expiresIn: process.env.REFRESH_TOKEN_EXPIRESIN }
            );
            users_sso
              .update(
                { refresh_token: refreshToken },
                {
                  where: {
                    id: results[0].id,
                  },
                }
              )
              .then(() => {
                res.cookie("refreshToken", refreshToken, {
                  httpOnly: true,
                  sameSite: 'Strict',
                  secure: COOKIE_SECURE,
                  maxAge: 6 * 60 * 60 * 1000
                });
                const csrfToken = crypto.randomUUID();
                res.cookie("XSRF-TOKEN", csrfToken, {
                  httpOnly: true,
                  sameSite: "Strict", // atau 'Lax' tergantung kebutuhan
                  secure: COOKIE_SECURE,
                });
                res.status(201).send({
                  status: true,
                  message: "access token created",
                  data: {
                    access_token: accessToken,
                    csrfToken: csrfToken,
                  },
                });
              })
              .catch((err) => {
                res.status(404).send({
                  status: false,
                  message: err,
                });
                return;
              });
          }
        );
      })
      .catch((err) => {
        res.status(404).send({
          status: false,
          message: err,
        });
        return;
      });
  } catch (error) {
    res.status(400).send({
      status: false,
      message: error.message,
    });
    return;
  }
};

export const loginSSOAdmin = async (req, res) => {
  const token = req.query.token;

  try {
    // Server SSO publik: https://akun-yankes.kemkes.go.id/sso/v1/token
    const sso = await cekTokenSSO(
      "http://192.168.50.86/sso/v1/token",
      token,
      "SSO admin"
    );
    if (!sso.email) {
      res.status(sso.status).send({ status: false, message: sso.message });
      return;
    }
    const email_sso = sso.email;

    users_sso
      .findAll({
        attributes: [
          "id",
          "nama",
          "email",
          "password",
          "rs_id",
          "jenis_user_id",
          "created_at",
          "modified_at",
        ],
        where: {
          email: email_sso,
          jenis_user_id: {
            [Op.not]: 4,
          },
          is_active: 1,
        },
      })
      .then((results) => {
        if (!results.length) {
          res.status(404).send({
            status: false,
            message: "email not found",
          });
          return;
        }
        const payloadObject = {
          id: results[0].id,
          nama: results[0].nama,
          email: results[0].email,
          satKerId: results[0].rs_id,
          jenisUserId: results[0].jenis_user_id,
        };

        const payloadObjectRefreshToken = {
          id: results[0].id,
        };

        const accessToken = jsonWebToken.sign(
          payloadObject,
          process.env.ACCESS_TOKEN_SECRET,
          { expiresIn: process.env.ACCESS_TOKEN_EXPIRESIN }
        );
        jsonWebToken.verify(
          accessToken,
          process.env.ACCESS_TOKEN_SECRET,
          (err, result) => {
            const refreshToken = jsonWebToken.sign(
              payloadObjectRefreshToken,
              process.env.REFRESH_TOKEN_SECRET,
              { expiresIn: process.env.REFRESH_TOKEN_EXPIRESIN }
            );
            users
              .update(
                { refresh_token: refreshToken },
                {
                  where: {
                    id: results[0].id,
                  },
                }
              )
              .then(() => {
                res.cookie("refreshToken", refreshToken, {
                  httpOnly: true,
                  // maxAge: 24 * 60 * 60 * 1000
                  maxAge: 1000 * 60 * 60 * 24,
                });
                res.status(201).send({
                  status: true,
                  message: "access token created",
                  data: {
                    access_token: accessToken,
                  },
                });
              })
              .catch((err) => {
                res.status(404).send({
                  status: false,
                  message: err,
                });
                return;
              });
          }
        );
      })
      .catch((err) => {
        res.status(404).send({
          status: false,
          message: err,
        });
        return;
      });
  } catch (error) {
    res.status(400).send({
      status: false,
      message: error.message,
    });
    return;
  }
};

export const logout = (req, res) => {
  // Selalu hapus semua cookie sesi, walaupun refreshToken sudah tidak ada,
  // agar tidak ada sisa cookie (XSRF-TOKEN / connect.sid) setelah logout.
  const cookieOptions = { path: "/", httpOnly: true, secure: COOKIE_SECURE };
  res.clearCookie("refreshToken", { ...cookieOptions, sameSite: "Strict" });
  res.clearCookie("XSRF-TOKEN", { ...cookieOptions, sameSite: "Strict" });
  res.clearCookie("connect.sid", cookieOptions);

  if (req.session) {
    req.session.destroy(() => res.sendStatus(200));
  } else {
    res.sendStatus(200);
  }

  //   users_sso
  //     .findAll({
  //       where: {
  //         refresh_token: refreshToken,
  //       },
  //     })
  //     .then((results) => {
  //       users_sso
  //         .update(
  //           { refresh_token: null },
  //           {
  //             where: {
  //               id: results[0].id,
  //             },
  //           }
  //         )
  //         .then((resultsUpdate) => {
  //           res.clearCookie("refreshToken");
  //           res.sendStatus(200);
  //         });
  //     })
  //     .catch((err) => {
  //       res.status(404).send({
  //         status: false,
  //         message: err,
  //       });
  //       return;
  //     });
};

export const insertUser = (req, res) => {
  const schema = Joi.object({
    nama: Joi.string().required(),
    email: Joi.string().required(),
    password: Joi.string().required(),
    kriteriaUserId: Joi.number().required(),
  });

  const { error, value } = schema.validate(req.body);

  if (error) {
    res.status(404).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  const schemaPasswordValidator = new passwordValidator();
  schemaPasswordValidator
    .is()
    .min(8)
    .is()
    .max(8)
    .has()
    .uppercase()
    .has()
    .lowercase()
    .has()
    .digits()
    .has()
    .symbols()
    .has()
    .not()
    .spaces();

  const passwordValidationResults = schemaPasswordValidator.validate(
    req.body.password,
    { details: true }
  );
  if (passwordValidationResults.length) {
    res.status(400).send({
      status: false,
      message: passwordValidationResults,
    });
    return;
  }

  const saltRound = 10;
  const plainPassword = req.body.password;
  bcrypt.hash(plainPassword, saltRound, (err, hash) => {
    if (err) {
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    }

    const data = [
      req.body.nama,
      req.body.email,
      hash,
      req.user.rsId,
      req.user.jenisUserId,
      req.body.kriteriaUserId,
    ];

    insert(data, (err, results) => {
      if (err) {
        res.status(422).send({
          status: false,
          message: err,
        });
        return;
      }
      res.status(201).send({
        status: true,
        message: "data created",
        data: {
          id: results[0],
        },
      });
    });
  });
};

export const changePassword = async (req, res) => {
  const schema = Joi.object({
    passwordLama: Joi.string().required(),
    passwordBaru: Joi.string().required(),
    passwordBaruConfirmation: Joi.string()
      .required()
      .valid(Joi.ref("passwordBaru")),
  });

  const { error, value } = schema.validate(req.body);

  if (error) {
    res.status(404).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  try {
    const passwordLama = await users.findOne({
      attributes: ["password"],
      where: {
        id: req.params.id,
      },
    });

    const compareResult = await bcrypt.compare(
      req.body.passwordLama,
      passwordLama.dataValues.password
    );
    if (!compareResult) {
      res.status(404).json({
        status: false,
        message: "password lama tidak sesuai",
      });
      return;
    }

    const saltRound = 10;
    const plainPassword = req.body.passwordBaru;
    const password = await bcrypt.hash(plainPassword, saltRound);
    const update = await users.update(
      {
        password: password,
      },
      {
        where: {
          id: req.params.id,
        },
      }
    );
    res.status(200).json({
      status: true,
      message: update,
    });
  } catch (error) {
    console.error(error.message);
  }
};

export const loginadmin = (req, res) => {
  const schema = Joi.object({
    userName: Joi.string().required(),
    password: Joi.string().required(),
  });

  const { error, value } = schema.validate(req.body);

  if (error) {
    res.status(404).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  users
    .findAll({
      attributes: [
        "id",
        "jenis_user_id",
        "nama",
        "email",
        "password",
        "rs_id",
        "created_at",
        "modified_at",
      ],
      where: {
        email: req.body.userName,
        jenis_user_id: {
          [Op.not]: 4,
        },
      },
    })
    .then((results) => {
      if (!results.length) {
        res.status(404).send({
          status: false,
          message: "email not found",
        });
        return;
      }
      bcrypt.compare(
        req.body.password,
        results[0].password,
        (error, compareResult) => {
          if (compareResult == false) {
            res.status(404).send({
              status: false,
              message: "wrong password",
            });
            return;
          }
          const payloadObject = {
            id: results[0].id,
            jenis_user_id: results[0].jenis_user_id,
            nama: results[0].nama,
            email: results[0].email,
            rsId: results[0].rs_id,
          };

          const accessToken = jsonWebToken.sign(
            payloadObject,
            process.env.ACCESS_TOKEN_SECRET,
            { expiresIn: process.env.ACCESS_TOKEN_EXPIRESIN }
          );
          jsonWebToken.verify(
            accessToken,
            process.env.ACCESS_TOKEN_SECRET,
            (err, result) => {
              const refreshToken = jsonWebToken.sign(
                payloadObject,
                process.env.REFRESH_TOKEN_SECRET,
                { expiresIn: process.env.REFRESH_TOKEN_EXPIRESIN }
              );
              users
                .update(
                  { refresh_token: refreshToken },
                  {
                    where: {
                      id: results[0].id,
                    },
                  }
                )
                .then(() => {
                  res.cookie("refreshToken", refreshToken, {
                    httpOnly: true,
                    maxAge: 24 * 60 * 60 * 1000,
                  });
                  res.status(201).send({
                    status: true,
                    message: "access token created",
                    data: {
                      name: results[0].nama,
                      access_token: accessToken,
                    },
                  });
                })
                .catch((err) => {
                  res.status(404).send({
                    status: false,
                    message: err,
                  });
                  return;
                });
            }
          );
        }
      );
    })
    .catch((err) => {
      res.status(404).send({
        status: false,
        message: err,
      });
      return;
    });
};

export const logoutadmin = (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    res.status(204).send({
      status: false,
      message: "No",
    });
    return;
  }
  users_sso
    .findAll({
      where: {
        refresh_token: refreshToken,
      },
    })
    .then((results) => {
      users_sso
        .update(
          { refresh_token: null },
          {
            where: {
              id: results[0].id,
            },
          }
        )
        .then((resultsUpdate) => {
          res.clearCookie("refreshToken");
          res.sendStatus(200);
        });
    })
    .catch((err) => {
      res.status(404).send({
        status: false,
        message: err,
      });
      return;
    });
};
