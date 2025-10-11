const ActionLocker = require("@Utils/actionLocker");
const GameTransferService = require("@Services/game_api/game_transfer.service");

module.exports = {
    onData: async (socket, data) => {
        try {
            if (!data.action) {
                return socket.red(
                    SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                        notify_type: "notify",
                        notify_data: {
                            type: "error",
                            message: "Thiếu action parameter!",
                        },
                    })
                );
            }

            switch (data.action) {
                case "wallet_transfer":
                    await handleWalletTransfer(socket, data);
                    break;
                case "get_game_balance":
                    await handleGetGameBalance(socket, data);
                    break;
                default:
                    return socket.red(
                        SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                type: "error",
                                message: "Action không hợp lệ!",
                            },
                        })
                    );
            }
        } catch (error) {
            console.log("GameTransfer socket error:", error);
            return socket.red(
                SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                    notify_type: "notify",
                    notify_data: {
                        type: "error",
                        message: "Có lỗi xảy ra, vui lòng thử lại!",
                    },
                })
            );
        }
    },
};

// Wallet Transfer - tương tự backend-tcg
async function handleWalletTransfer(socket, data) {
    if (UTIL.checkMissingKey(data, "amount")) return;
    if (UTIL.checkMissingKey(data, "type")) return;
    if (UTIL.checkMissingKey(data, "transferType")) return;

    const amount = data.amount >> 0;
    const type = data.type;
    const transferType = data.transferType >> 0;

    if (amount <= 0) {
        return socket.red(
            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                notify_type: "notify",
                notify_data: {
                    type: "error",
                    message: "Số tiền không hợp lệ!",
                },
            })
        );
    }

    if (transferType !== 1 && transferType !== 2) {
        return socket.red(
            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                notify_type: "notify",
                notify_data: {
                    type: "error",
                    message: "Loại chuyển quỹ không hợp lệ!",
                },
            })
        );
    }

    const lockAction = {
        key: `app:user:wallet_transfer:${socket.UID}:${type}`,
        time: 3000,
    };

    const actionHandle = await ActionLocker.lockAndRun(
        lockAction.key,
        async () => {
            const user = await AppUserModel.findOne({
                where: { id: socket.UID },
            });

            if (!user) {
                return socket.red(
                    SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                        notify_type: "notify",
                        notify_data: {
                            type: "error",
                            message: "Người dùng không tồn tại!",
                        },
                    })
                );
            }

            const result = await GameTransferService.WalletTransfer(user, {
                amount,
                type,
                transferType,
            });

            if (result.code === 200) {
                // Cập nhật số dư cho user
                socket.red(
                    SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                        user: { balance: result.data.user.balance },
                    })
                );

                // Thông báo thành công
                socket.red(
                    SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                        notify_type: "notify",
                        notify_data: {
                            type: "success",
                            message: result.data.msg,
                        },
                    })
                );
            } else {
                socket.red(
                    SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                        notify_type: "notify",
                        notify_data: {
                            type: "error",
                            message: result.message,
                        },
                    })
                );
            }
        },
        lockAction.time,
        false
    );

    if (!actionHandle) {
        return socket.red(
            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                notify_type: "notify",
                notify_data: {
                    type: "error",
                    message: "Bạn thao tác quá nhanh!",
                },
            })
        );
    }
}

// Lấy số dư game
async function handleGetGameBalance(socket, data) {
    if (UTIL.checkMissingKey(data, "product_type")) return;

    const product_type = data.product_type;

    const user = await AppUserModel.findOne({
        where: { id: socket.UID },
    });

    if (!user) {
        return socket.red(
            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                notify_type: "notify",
                notify_data: {
                    type: "error",
                    message: "Người dùng không tồn tại!",
                },
            })
        );
    }

    const result = await GameTransferService.GetGameBalance(user, product_type);

    if (result.code === 200) {
        socket.red(
            SOCKET_RESP_DATA(SOCKET_EVENT.GAME_TRANSFER, {
                action: "game_balance",
                balance: result.data.balance,
                product_type: product_type,
            })
        );
    } else {
        socket.red(
            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                notify_type: "notify",
                notify_data: {
                    type: "error",
                    message: result.message,
                },
            })
        );
    }
}
