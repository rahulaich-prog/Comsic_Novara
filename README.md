# 🌌 NASA Asteroid Tracker with MongoDB

A sophisticated Express.js application that fetches Near Earth Object (NEO) data from NASA's API, stores it in MongoDB Atlas, and displays it in a beautiful, responsive web interface with intelligent caching and customizable settings.

## ✨ Features

### 🛰️ **Smart Data Management**
- **MongoDB Atlas Integration**: Stores asteroid data persistently in the cloud
- **Intelligent Caching**: Fetches from database by default, reducing API calls
- **API Cooldown Protection**: 15-minute cooldown between NASA API calls (customizable)
- **Data Freshness**: Smart refresh system updates existing records

### 📊 **Rich Asteroid Information**
- Asteroid name and NASA reference ID
- Estimated diameter (min/max in kilometers)
- Velocity (km/s) and miss distance
- Close approach date and full timestamp
- Potentially hazardous asteroid classification
- NASA JPL database links
- Last update timestamps

### 🎨 **Advanced User Interface**
- **Beautiful Space Theme**: Gradient backgrounds and smooth animations
- **Responsive Design**: Optimized for desktop, tablet, and mobile
- **Pagination**: Handle large datasets with page navigation
- **Real-time Status**: Shows data source (Database vs NASA API)
- **Statistics Dashboard**: Totals, hazardous vs safe asteroids
- **Interactive Controls**: Date ranges, page size selection

### ⚙️ **Highly Customizable Settings**
- **API Cooldown Period**: Adjust time between NASA API calls
- **Records Per Page**: Control pagination size
- **Default Date Ranges**: Set preferred search periods
- **Auto-refresh Options**: Enable/disable automatic updates
- **Persistent Configuration**: Settings stored in database

### 🔒 **Robust Error Handling**
- **Graceful Fallbacks**: Database errors don't break the app
- **Detailed Logging**: Track API calls and system events
- **User-Friendly Messages**: Clear error reporting
- **Cooldown Management**: Prevents API rate limiting

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB Atlas account (free tier available)

### Installation

1. **Clone & Setup**
   ```bash
   cd backend
   npm install
   ```

2. **Configure MongoDB Atlas**
   - Follow the detailed [MongoDB Setup Guide](./MONGODB_SETUP.md)
   - Update `.env` file with your connection string

3. **Start the Application**
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

4. **Access the Dashboard**
   ```
   http://localhost:3000
   ```

## 📡 API Endpoints

### Core Endpoints
- `GET /` - Main dashboard interface
- `GET /api/asteroids` - Fetch asteroids from database
  - `?start_date=YYYY-MM-DD` - Filter by date range
  - `?end_date=YYYY-MM-DD` 
  - `?page=1&limit=50` - Pagination controls
- `POST /api/asteroids/refresh` - Refresh data from NASA API
- `GET /api/status` - System status and cooldown info

### Settings & Configuration
- `GET /api/settings` - Get all settings
- `PUT /api/settings/{key}` - Update specific setting

### Example API Response
```json
{
  "success": true,
  "data": [
    {
      "id": "2465633",
      "name": "465633 (2009 JR5)",
      "estimatedDiameter": {
        "min": 0.217,
        "max": 0.485
      },
      "velocity": "18.1279360862",
      "missDistance": "45290298.225725659",
      "closeApproachDate": "2015-Sep-08 20:28",
      "closeApproachDateFull": "2015-Sep-08 20:28",
      "isHazardous": true,
      "absoluteMagnitude": 20.44,
      "nasaJplUrl": "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2465633",
      "lastUpdated": "2026-02-08T15:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 127,
    "pages": 3
  },
  "dateRange": "2015-09-07 to 2015-09-08",
  "source": "database",
  "apiCallInfo": {
    "lastCall": "2026-02-08T15:00:00.000Z",
    "nextAllowed": "2026-02-08T15:15:00.000Z",
    "cooldownMinutes": 15,
    "canCallNow": false
  }
}
```

## 🏗️ Architecture

### Project Structure
```
backend/
├── server.js              # Main Express server with MongoDB integration
├── models/
│   └── index.js           # MongoDB schemas and database connection
├── package.json           # Dependencies & scripts  
├── .env                   # Environment configuration
├── public/
│   └── index.html         # Advanced frontend interface
├── README.md              # This documentation
└── MONGODB_SETUP.md       # Database setup guide
```

### Database Schema

#### Asteroids Collection
```javascript
{
  asteroidId: String,        // NASA reference ID
  name: String,              // Asteroid name
  estimatedDiameter: {       // Size range in km
    min: Number,
    max: Number
  },
  velocity: Number,          // km/s
  missDistance: Number,      // km from Earth
  closeApproachDate: String, // Approach date
  isHazardous: Boolean,      // Threat level
  absoluteMagnitude: Number, // Brightness
  nasaJplUrl: String,        // NASA details link
  dateRange: {               // Query parameters
    startDate: String,
    endDate: String
  },
  lastUpdated: Date,         // Cache timestamp
  source: String             // Data origin
}
```

#### Settings Collection
```javascript
{
  key: String,               // Setting identifier
  value: Mixed,              // Setting value
  description: String,       // Human description
  updatedBy: String,         // Last modifier
  timestamps: true           // Created/updated dates
}
```

#### API Call Logs
```javascript
{
  endpoint: String,          // API endpoint called
  parameters: Object,        // Request parameters
  timestamp: Date,           // Call time
  success: Boolean,          // Success status
  recordsUpdated: Number,    // Data updated count
  error: String              // Error message if failed
}
```

## ⚙️ Configuration

### Environment Variables
```env
# Database (Required)
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/asteroid-tracker

# Server Settings
PORT=3000

# NASA API
NASA_API_KEY=your_nasa_api_key

# Cache & Cooldown (Optional)
API_COOLDOWN_MINUTES=15
DEFAULT_CACHE_DURATION=60
DEFAULT_START_DATE=2015-09-07
DEFAULT_END_DATE=2015-09-08
```

### Customizable Settings (via UI)
- **API Cooldown**: 1-60 minutes between NASA calls
- **Records Per Page**: 10-200 asteroids per page
- **Auto Refresh**: Enable/disable automatic data updates
- **Default Date Range**: Preferred search parameters

## 🔧 Usage Examples

### Basic Operations
```bash
# Search database for asteroids
curl "http://localhost:3000/api/asteroids?start_date=2015-09-07&end_date=2015-09-08"

# Refresh from NASA API (respects cooldown)
curl -X POST http://localhost:3000/api/asteroids/refresh \
  -H "Content-Type: application/json" \
  -d '{"start_date":"2015-09-07","end_date":"2015-09-08"}'

# Check system status
curl "http://localhost:3000/api/status"

# Update cooldown setting
curl -X PUT http://localhost:3000/api/settings/api_cooldown_minutes \
  -H "Content-Type: application/json" \
  -d '{"value": 20, "description": "Extended cooldown period"}'
```

### Frontend Features
1. **Search Database**: Query cached asteroid data instantly
2. **Refresh from NASA**: Get latest data (respects cooldown)
3. **Settings Panel**: Customize behavior through UI
4. **Pagination**: Navigate through large result sets
5. **Status Monitoring**: Real-time cooldown and source indicators

## 🛠️ Development

### Local Development
```bash
# Install dependencies
npm install

# Start with auto-reload
npm run dev

# View logs
npm start 2>&1 | tee asteroid.log
```

### Adding Features
1. **New Data Fields**: Update `extractAndSaveAsteroidData()` in `server.js`
2. **UI Components**: Modify `public/index.html` 
3. **API Endpoints**: Add routes in `server.js`
4. **Database Models**: Extend schemas in `models/index.js`

### Testing
```javascript
// Example: Test asteroid data extraction
const response = await axios.get('https://api.nasa.gov/neo/rest/v1/feed', {
  params: { start_date: '2015-09-07', end_date: '2015-09-08', api_key: 'DEMO_KEY' }
});
const asteroids = await extractAndSaveAsteroidData(response.data, '2015-09-07', '2015-09-08');
console.log(`Processed ${asteroids.length} asteroids`);
```

## 🚨 Troubleshooting

### Common Issues
1. **MongoDB Connection Failed**
   - Check connection string in `.env`
   - Verify IP allowlist in Atlas
   - Confirm username/password

2. **NASA API Rate Limiting**
   - Application automatically handles cooldowns
   - Check status endpoint for next allowed call time
   - Consider getting your own API key from api.nasa.gov

3. **Data Not Refreshing**
   - Check cooldown status in UI
   - Verify NASA API key validity
   - Monitor console logs for errors

### Performance Optimization
- Enable MongoDB indexes on frequently queried fields
- Adjust page sizes based on usage patterns
- Monitor API call frequency and cooldown settings
- Use MongoDB Atlas performance insights

## 📈 Monitoring

### Database Metrics
- Document count and data size
- Query performance and indexes
- Connection usage and errors

### Application Metrics
- API call frequency and success rates
- Response times and error rates
- User interaction patterns

### Alerts & Logging
- Failed NASA API calls
- Database connection issues
- Settings changes and updates

## 🔒 Security Best Practices

1. **Database Security**
   - Use strong, unique passwords
   - Whitelist specific IP addresses
   - Enable MongoDB Atlas monitoring

2. **API Security**
   - Protect NASA API key
   - Implement rate limiting
   - Validate all user inputs

3. **Application Security**
   - Use HTTPS in production
   - Sanitize database queries
   - Monitor for unusual activity

## 📚 Resources

- **MongoDB Atlas**: https://cloud.mongodb.com/
- **NASA NeoWs API**: https://api.nasa.gov/
- **Express.js**: https://expressjs.com/
- **Mongoose ODM**: https://mongoosejs.com/

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

MIT License - Feel free to use and modify as needed!

---

**Enjoy exploring the cosmos with your enhanced NASA Asteroid Tracker!** 🌌🚀