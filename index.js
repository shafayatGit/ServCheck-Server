require('dotenv').config()
const express = require('express')
const cors = require('cors')
const app = express()
const admin = require("firebase-admin");

const serviceAccount = require("./firebase-adminsdk-service-key.json");
const port = process.env.PORT || 3000
const {
    MongoClient,
    ServerApiVersion,
    ObjectId
} = require('mongodb');


// middleware
app.use(cors())
app.use(express.json())




const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.hm729vm.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});



admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});


const verifyFirebaseToken = async (req, res, next) => {
    const authHeader = req.headers.authorization
    console.log(authHeader)
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send({
            message: 'unauthorized access'
        })
    }
    const token = authHeader.split(' ')[1]
    console.log(token)
    try {
        const decoded = await admin.auth().verifyIdToken(token)
        req.decoded = decoded
        // console.log(decoded.email)
        next()
    } catch (error) {
        return res.status(401).send({
            message: 'unauthorized access'
        })
    }
}

const verifyTokenByEmail = (req, res, next) => {
    if (req.query.email !== req.decoded.email) {
        return res.status(403).send({
            message: 'forbidden access'
        })
    }
    next()
}

async function run() {
    try {

        const servicesCollection = client.db("ServCheck").collection("services")
        const reviewsCollection = client.db("ServCheck").collection("reviews")

        // for posting all services
        app.post("/services", async (req, res) => {
            const newService = req.body
            const result = await servicesCollection.insertOne(newService)
            res.send(result)
        })

        // for getting all services
        app.get("/services", async (req, res) => {
            // const email = req.query.email

            // // if (email !== req.decoded.email) {
            // //     return res.status(403).send({
            // //         message: 'forbidden access'
            // //     })
            // // }

            // // console.log('req from headers', req.headers)
            // const query = {}
            // if (email) {
            //     query.email = email
            // }
            const cursor = servicesCollection.find()
            const result = await cursor.toArray()
            res.send(result)
        })

        app.get("/MyServices", verifyFirebaseToken, async (req, res) => {
            const email = req.query.email

            // // // if (email !== req.decoded.email) {
            // // //     return res.status(403).send({
            // // //         message: 'forbidden access'
            // // //     })
            // // // }

            // // // console.log('req from headers', req.headers)
            const query = {}
            if (email) {
                query.email = email
            }
            const cursor = servicesCollection.find(query)
            const result = await cursor.toArray()
            res.send(result)
        })



        // for getting specific one service
        app.get("/services/:id", verifyFirebaseToken, async (req, res) => {
            const id = req.params.id
            const query = {
                _id: new ObjectId(id)
            }
            const result = await servicesCollection.findOne(query)
            res.send(result)
        })

        // for Updating
        app.patch("/services/:id", async (req, res) => {
            const id = req.params.id

            const filter = {
                _id: new ObjectId(id)
            }
            const updatedService = req.body
            const updateDoc = {
                $set: updatedService

            }
            const result = await servicesCollection.updateOne(filter, updateDoc)
            res.send(result)
        })
        // Delete
        app.delete("/services/:id", async (req, res) => {
            const id = req.params.id
            const query = {
                _id: new ObjectId(id)
            }
            const result = await servicesCollection.deleteOne(query)
            res.send(result)
        })




        // review section
        app.post("/reviews", async (req, res) => {
            const newReview = req.body
            const result = await reviewsCollection.insertOne(newReview)
            res.send(result)
        })

        // for getting all services
        app.get("/reviews", async (req, res) => {
            // const email = req.query.email
            // const query = {}
            // if (email) {
            //     query.email = email
            // }
            const cursor = reviewsCollection.find()
            const result = await cursor.toArray()
            res.send(result)
        })
        app.get("/myReviews", verifyFirebaseToken, async (req, res) => {
            const email = req.query.email
            const query = {}
            if (email) {
                query.email = email
            }
            const cursor = reviewsCollection.find(query)
            const result = await cursor.toArray()
            res.send(result)
        })

        app.get("/reviews/:id", async (req, res) => {
            try {
                const id = req.params.id;
                // if (!ObjectId.isValid(id)) {
                //     return res.status(400).send({
                //         error: "Invalid ID format"
                //     });
                // }

                const query = {
                    cardId: id
                };

                const result = await reviewsCollection.find(query).toArray();

                if (!result) {
                    return res.status(404).send({
                        error: "Review not found"
                    });
                }

                res.send(result);
            } catch (error) {
                console.error("Error fetching review:", error);
                res.status(500).send({
                    error: "Internal Server Error"
                });
            }
        });
        // updating review
        app.patch("/reviews/:id", async (req, res) => {
            const id = req.params.id

            const filter = {
                _id: new ObjectId(id)
            }
            const updatedReview = req.body
            const updateDoc = {
                $set: updatedReview

            }
            const result = await reviewsCollection.updateOne(filter, updateDoc)
            res.send(result)
        })
        // deleting review
        app.delete("/reviews/:id", async (req, res) => {
            const id = req.params.id
            const query = {
                _id: new ObjectId(id)
            }
            const result = await reviewsCollection.deleteOne(query)
            res.send(result)
        })






        // Connect the client to the server	(optional starting in v4.7)
        // await client.connect();
        // // Send a ping to confirm a successful connection
        // await client.db("admin").command({
        //     ping: 1
        // });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error

    }
}
run().catch(console.dir);


app.get('/', (req, res) => {
    res.send('ServCheck server')
})

app.listen(port, () => {
    console.log(`server is running on port ${port}`)
})