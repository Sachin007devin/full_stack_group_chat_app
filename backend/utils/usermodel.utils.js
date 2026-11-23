const userModel = require('../models/user.model')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcrypt')
const { Op } = require('sequelize')

const signInUser = async (data) => {
    try {
         const { Username, Email, phone, password, countryPin } = data

    const isUserExist = await userModel.findOne({
        where: { Email: Email }
    })

    if (isUserExist) {
        const err = new Error('Try logging in with this account')
        err.statusCode = 400
        err.error = 'User Already Exist!!'
        throw err
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const user = await userModel.create({
        Username,
        Email,
        phone,
        password: hashedPassword,
        countryPin
    })

    const token = jwt.sign({ id: user.id, Username, Email, phone }, process.env.SECRET_KEY)
    const responseData = { Username, Email, phone }
    return { token, responseData }

    } catch (error) {
        throw error
    }
   
}

const getUserLoggedIn = async (credentials) => {
    try {
          const { emailOrPhone, password } = credentials

    const isUserExist = typeof emailOrPhone === 'string'
        ? await userModel.findOne({ where: { Email: emailOrPhone } })
        : await userModel.findOne({ where: { phone: emailOrPhone } })

    if (!isUserExist) {
        const err = new Error('Try creating an Account First or enter the correct password')
        err.statusCode = 400
        err.error = 'Email/phone or Password is wrong'
        throw err
    }

    const isPasswordCorrect = await bcrypt.compare(password, isUserExist.password)
    if (!isPasswordCorrect) {
        const err = new Error('Try creating an Account First or enter the correct password')
        err.statusCode = 400
        err.error = 'Email/phone or Password is wrong'
        throw err
    }

    const token = jwt.sign(
        { id: isUserExist.id, Username: isUserExist.Username, Email: isUserExist.Email, phone: isUserExist.phone },
        process.env.SECRET_KEY
    )

    return token
    } catch (error) {
        throw error
    }
  
}

const fetchUsersExceptId =  async(id)=>{
    try {
        if(!id){
             const err = new Error('Some Internal Error')
        err.statusCode = 400
        err.error = 'please provide id to exclude in fetching!'
        throw err
        }

        return await userModel.findAll({
            where:{
                id:{[Op.ne]:id}
            },
            attributes:['id','Username','Email']
        })
    } catch (error) {
        throw error
    }
}

const fetchUserById= async(id)=>{
    try {
        
        const user = await userModel.findByPk(id)

        if(!user){
        const err = new Error(`User with current credentials didn't exist`)
        err.statusCode = 400
        err.error = 'Email/phone or Password is wrong'
        throw err
        }

        return user
    } catch (error) {
        throw error
    }
}
module.exports = {
    signInUser,
    getUserLoggedIn,
    fetchUsersExceptId,
    fetchUserById
}