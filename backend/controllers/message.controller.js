const { Op, where } = require('sequelize');
const { messageModel } = require('../models');
const { sendResponse, errorResponse } = require('../utils/responseHandlers');
const { fetchUsersExceptId, fetchUserById } = require('../utils/usermodel.utils');

// 1. Store / Send a New Message
const sendMessage = async (req, res) => {
  try {
    const senderId = req.user.id; // Auth middleware se aayega
    const { receiverId } = req.params
    const { content, messageType = 'text', mediaUrl } = req.body;

    // console.log( senderId,
    //       parseInt(receiverId,10),
    //       content,
    //       messageType,
    //       mediaUrl)

    if (!receiverId || (!content && !mediaUrl)) {
      return errorResponse(res, {
        statusCode: 400,
        message: 'Receiver and message content/media are required.',
        error: 'All fields are required!!'
      })
    }

    const newMessage = await messageModel.create({
      senderId,
      receiverId,
      content,
      messageType,
      mediaUrl
    });

    const onlineClients = req.app.get('onlineClients')
    const io = req.app.get('io')

    const receiverSocketId = onlineClients.get(parseInt(receiverId,10))

    if(receiverSocketId){
      io.to(receiverSocketId).emit('new_message',newMessage)
    }
    return sendResponse(res, {
      statusCode: 201,
      message: 'message stored successfully',
      data: newMessage
    })
  } catch (error) {
    return errorResponse(res, {
      statusCode: 500,
      message: 'some internal error occurred',
      error: error.message
    })
  }
};

// 2. Fetch Chat History (Latest 10 + Scroll Up Pagination)
const getMessages = async (req, res) => {
  try {
    const loggedInUserId = req.user.id;
    const { receiverId } = req.params;
    const { beforeId, limit = 10 } = req.query; // beforeId = sabse upar wale message ki ID

    if (!receiverId) {
      return errorResponse(res, {
        status: 400,
        message: `It's not you.It's Us`,
        error: 'Receiver Id not Found!!'
      })
    }

    // Core condition: (Sender=Me & Receiver=Robin) OR (Sender=Robin & Receiver=Me)
    const whereClause = {
      [Op.or]: [
        { senderId: loggedInUserId, receiverId: receiverId },
        { senderId: receiverId, receiverId: loggedInUserId }
      ]
    };

    // Agar user upar scroll kar raha hai, toh beforeId se purane messages lao
    if (beforeId) {
      whereClause.id = { [Op.lt]: parseInt(beforeId, 10) };
    }

    // Latest 10 fetch karo (DESC order mein)
    const messages = await messageModel.findAll({
      where: whereClause,
      order: [['id', 'DESC']],
      limit: parseInt(limit, 10)
    });

    // Frontend mein chronological (purana upar, naya niche) dikhane ke liye reverse karo
    const chronologicalMessages = messages.reverse();

    return sendResponse(res, {
      statusCode: 200,
      message: 'message fetched successfully',
      data: { chronologicalMessages, hasMore: messages.length === parseInt(limit, 10) }
    })
  } catch (error) {
    return errorResponse(res, {
      statusCode: 500,
      message: 'some internal error occurred',
      error: error.message
    })
  }
};

const fetchCurrentUserDetail = async (req, res) => {

  try {
    const userId = req.user.id

    const user = await fetchUserById(userId)

    const data = {
      id: userId,
      name: user.Username || user.Email,
      avatar: user.Username ? user.Username.charAt(0).toUpperCase() : '👤',
    }
    return sendResponse(res, {
      statusCode: 200,
      message: 'Contacts fetched successfully',
      data: data
    })

  } catch (error) {
    return errorResponse(res, {
      statusCode: 500,
      message: 'some internal error occurred',
      error: error.message
    })
  }

}

const getSideBarData = async (req, res) => {
  try {

    const myUserId = req.user.id

    const users = await fetchUsersExceptId(myUserId)

    const contactsList = await Promise.all(
      users.map(async (u) => {


        const lastMsg = await messageModel.findOne({
          where: {
            [Op.or]: [
              { senderId: myUserId, receiverId: u.id },
              { senderId: u.id, receiverId: myUserId }
            ]
          },
          order: [['createdAt', 'DESC']]
        })

        const unreadCount = await messageModel.count({
          where: {
            senderId: u.id,
            receiverId: myUserId,
            isRead: false
          }
        })

        return {
          id: u.id,
          name: u.Username || u.Email,
          avatar: u.Username ? u.Username.charAt(0).toUpperCase() : '👤',
          preview: lastMsg ? (lastMsg.content || `📎 ${lastMsg.messageType}`) : 'Tap to start chatting',
          time: lastMsg ? lastMsg.createdAt : null,
          unread: unreadCount
        }
      })
    )

    contactsList.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));

    return sendResponse(res, {
      statusCode: 200,
      message: 'Contacts fetched successfully',
      data: contactsList
    })
  } catch (error) {
    return errorResponse(res, {
      statusCode: 500,
      message: 'some internal error occurred',
      error: error.message
    })
  }
}
module.exports = {
  sendMessage,
  getMessages,
  getSideBarData,
  fetchCurrentUserDetail
}