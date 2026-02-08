# 🚀 MongoDB Atlas Setup Guide

Follow these steps to set up your MongoDB Atlas database for the NASA Asteroid Tracker:

## Step 1: Create MongoDB Atlas Account
1. Go to [https://cloud.mongodb.com/](https://cloud.mongodb.com/)
2. Sign up for a free account or log in
3. Create a new project (e.g., "Asteroid Tracker")

## Step 2: Create a Cluster
1. Click "Build a Database"
2. Choose "FREE" M0 cluster
3. Select your preferred region (closest to you)
4. Click "Create Cluster" (wait 1-3 minutes for setup)

## Step 3: Configure Database Access
### Create Database User:
1. Go to "Database Access" in the left sidebar
2. Click "Add New Database User"
3. Choose "Password" authentication
4. Username: `asteroid-admin` (or your choice)
5. Password: Generate a secure password (save it!)
6. Database User Privileges: "Atlas admin"
7. Click "Add User"

### Configure Network Access:
1. Go to "Network Access" in the left sidebar  
2. Click "Add IP Address"
3. Choose "Allow Access from Anywhere" (0.0.0.0/0) for development
   - For production, use specific IP addresses
4. Click "Confirm"

## Step 4: Get Connection String
1. Go to "Databases" in the left sidebar
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Select "Node.js" and version "4.1 or later"
5. Copy the connection string

## Step 5: Update Your .env File
1. Open `backend/.env` file
2. Replace the MONGODB_URI with your connection string:
   ```
   MONGODB_URI=mongodb+srv://asteroid-admin:<password>@cluster0.abc123.mongodb.net/asteroid-tracker?retryWrites=true&w=majority
   ```
3. Replace `<password>` with your actual database user password
4. Replace `cluster0.abc123` with your actual cluster name

## Step 6: Start Your Application
```bash
cd backend
npm start
```

## 🔧 Development Tips

### Using MongoDB Compass (Optional)
1. Download [MongoDB Compass](https://www.mongodb.com/try/download/compass)
2. Use the same connection string to visually browse your database
3. Great for debugging and data inspection

### Database Collections Created:
- `asteroids` - Stores NASA asteroid data
- `apicalllogs` - Tracks API call history and cooldowns  
- `settings` - Application configuration settings

### Environment Variables:
```env
# Required - Replace with your Atlas connection string
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/asteroid-tracker

# Optional - Customize as needed
API_COOLDOWN_MINUTES=15      # Cooldown between NASA API calls
DEFAULT_CACHE_DURATION=60    # How long to cache data
PORT=3000                    # Server port
NASA_API_KEY=your_key_here   # Get from api.nasa.gov
```

## 🚨 Common Issues & Solutions

### Connection Error: "MongoNetworkError"
- Check your internet connection
- Verify IP address is whitelisted (Network Access)
- Confirm username/password in connection string

### Authentication Failed
- Double-check username and password
- Ensure password doesn't contain special characters that need URL encoding
- Verify database user has proper privileges

### Database Not Found
- The database will be created automatically on first use
- Make sure connection string ends with `/asteroid-tracker`

## 📊 Monitoring Your Database
1. Go to MongoDB Atlas dashboard
2. Click on your cluster
3. View "Metrics" tab to see:
   - Data size
   - Number of documents  
   - Connection count
   - Operations per second

## 🔒 Security Best Practices
1. Use strong, unique passwords
2. Whitelist only necessary IP addresses
3. Enable MongoDB Atlas monitoring and alerts
4. Consider using MongoDB Atlas App Services for additional security
5. Regularly rotate database credentials

## Need Help?
- MongoDB Atlas Documentation: https://docs.atlas.mongodb.com/
- Issues? Check the server console logs for detailed error messages
- Ensure all environment variables are set correctly