const express = require('express')

const router = express.Router()

const messageController = require('../controllers/message.controller')
const authenticate = require('../middlewares/auth.middleware')

router.post('/send/:receiverId' ,authenticate, messageController.sendMessage)

router.get('/currentUserDetail',authenticate , messageController.fetchCurrentUserDetail)

router.get('/contacts' , authenticate , messageController.getSideBarData)

router.get('/:receiverId', authenticate ,messageController.getMessages)

module.exports = router