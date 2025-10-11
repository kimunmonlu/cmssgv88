require("module-alias/register");
require("@Loaders/db.connection");

const { AppUserTransferModel } = require("@Models/app/transfer/transfer.model");

async function addColumeTransferBalance() {
       const transfers = await AppUserTransferModel.findAll();

       await Promise.all(
              transfers.map(async (transfer) => {
                     if (transfer.nickname == "" && transfer.receiver_nickname == "") {
                            transfer.nickname = transfer.username;
                            transfer.receiver_nickname = transfer.receiver_username;
                            await transfer.save();
                            console.log(`Update transfer: ${transfer.id}`);
                     } else {
                            console.log(
                                   `Transfer: ${transfer.id} has nickname: ${transfer.nickname} and ${transfer.receiver_nickname}`,
                            );
                     }
              }),
       );

       console.log("SUCCESS!");
}

addColumeTransferBalance();
