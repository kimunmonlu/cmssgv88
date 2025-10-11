require("module-alias/register");
require("@Loaders/db.connection");

const { GameXocdiaChatModel } = require("@Models/game/xocdia/xocdia_chat.model");

async function addColumeNicknameChat() {
       const chats = await GameXocdiaChatModel.findAll();

       await Promise.all(
              chats.map(async (chat) => {
                     if (chat.nickname == "") {
                            chat.nickname = chat.username;
                            await chat.save();
                            console.log(`Update chat: ${chat.id}`);
                     } else {
                            console.log(`Chat: ${chat.id} has nickname: ${chat.nickname}`);
                     }
              }),
       );

       console.log("SUCCESS!");
}

addColumeNicknameChat();
