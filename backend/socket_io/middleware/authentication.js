const jwt = require('jsonwebtoken')

module.exports = (io)=>{
    //socket authentication
io.use((socket, next) => {
    try {
        const token = socket.handshake.auth?.token
        if (!token) return next(new Error('Token missing!!'))

        const decoded = jwt.verify(token, process.env.SECRET_KEY)
        socket.userId = decoded.id
        next()

    } catch (error) {
        console.error('Socket Auth Error:', error.message);
        next(new Error('Invalid token'));
    }

})
}