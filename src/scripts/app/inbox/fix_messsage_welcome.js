require("module-alias/register");

require("@Loaders/db.connection");

const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");

async function fixMessageWelcome() {
       const messages = await AppUserInboxModel.findAll({});

       for (const message of messages) {
              if (message.content.includes("0909090909")) {
                     message.content = message.content.replace("0909090909", "");
                     await message.save();
                     console.log(`Update: ${message.id} - ${message.content}`);
              }
       }

       console.log("SUCCESS!");
}

fixMessageWelcome();
