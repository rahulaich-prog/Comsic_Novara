require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');
const { Asteroid, ApiCallLog, Settings, connectDB, getSetting, updateSetting } = require('./models');

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// NASA API Configuration
const NASA_API_URL = 'https://api.nasa.gov/neo/rest/v1/feed';
const API_KEY = process.env.NASA_API_KEY || 'e9AU7gcCf5hG41XX7myUqIVTriVAaFjYiqZueHBO';

// Function to extract and save asteroid data to database
async function extractAndSaveAsteroidData(apiResponse, startDate, endDate) {
    const asteroids = [];
    
    if (apiResponse.near_earth_objects) {
        // Loop through each date
        for (const date of Object.keys(apiResponse.near_earth_objects)) {
            for (const asteroid of apiResponse.near_earth_objects[date]) {
                // Extract required data
                const asteroidData = {
                    asteroidId: asteroid.id,
                    name: asteroid.name,
                    estimatedDiameter: {
                        min: asteroid.estimated_diameter?.kilometers?.estimated_diameter_min || 0,
                        max: asteroid.estimated_diameter?.kilometers?.estimated_diameter_max || 0
                    },
                    velocity: parseFloat(asteroid.close_approach_data?.[0]?.relative_velocity?.kilometers_per_second) || 0,
                    missDistance: parseFloat(asteroid.close_approach_data?.[0]?.miss_distance?.kilometers) || 0,
                    closeApproachDate: asteroid.close_approach_data?.[0]?.close_approach_date || 'Unknown',
                    closeApproachDateFull: asteroid.close_approach_data?.[0]?.close_approach_date_full || 'Unknown',
                    isHazardous: asteroid.is_potentially_hazardous_asteroid || false,
                    absoluteMagnitude: asteroid.absolute_magnitude_h,
                    nasaJplUrl: asteroid.nasa_jpl_url,
                    dateRange: {
                        startDate,
                        endDate
                    },
                    lastUpdated: new Date(),
                    source: 'NASA_API'
                };
                
                // Save or update in database
                try {
                    await Asteroid.findOneAndUpdate(
                        { asteroidId: asteroid.id },
                        asteroidData,
                        { upsert: true, new: true }
                    );
                    asteroids.push(asteroidData);
                } catch (error) {
                    console.error(`Error saving asteroid ${asteroid.id}:`, error);
                }
            }
        }
    }
    
    return asteroids;
}

// Function to check if API call is within cooldown period
async function isApiCallAllowed() {
    const cooldownMinutes = await getSetting('api_cooldown_minutes', 15);
    const cutoffTime = new Date(Date.now() - (cooldownMinutes * 60 * 1000));
    
    const recentCall = await ApiCallLog.findOne({
        endpoint: 'nasa_neo_feed',
        timestamp: { $gte: cutoffTime },
        success: true
    }).sort({ timestamp: -1 });
    
    return !recentCall;
}

// Function to get last API call info
async function getLastApiCallInfo() {
    const lastCall = await ApiCallLog.findOne({
        endpoint: 'nasa_neo_feed'
    }).sort({ timestamp: -1 });
    
    const cooldownMinutes = await getSetting('api_cooldown_minutes', 15);
    const nextAllowedCall = lastCall ? 
        new Date(lastCall.timestamp.getTime() + (cooldownMinutes * 60 * 1000)) : 
        new Date();
    
    return {
        lastCall: lastCall?.timestamp,
        nextAllowed: nextAllowedCall,
        cooldownMinutes,
        canCallNow: new Date() >= nextAllowedCall
    };
}

// Function to log API call
async function logApiCall(startDate, endDate, success = true, recordsUpdated = 0, error = null) {
    try {
        await ApiCallLog.create({
            endpoint: 'nasa_neo_feed',
            parameters: { startDate, endDate },
            success,
            recordsUpdated,
            error: error?.message
        });
    } catch (err) {
        console.error('Error logging API call:', err);
    }
}

// API Routes

// Get asteroids from database (default endpoint)
app.get('/api/asteroids', async (req, res) => {
    try {
        const startDate = req.query.start_date || await getSetting('default_date_range.startDate', '2015-09-07');
        const endDate = req.query.end_date || await getSetting('default_date_range.endDate', '2015-09-08');
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || await getSetting('max_records_per_page', 50);
        const skip = (page - 1) * limit;

        // Get asteroids from database
        let asteroids = await Asteroid.find({
            $or: [
                { 'dateRange.startDate': startDate, 'dateRange.endDate': endDate },
                { closeApproachDate: { $gte: startDate, $lte: endDate } }
            ]
        })
        .sort({ closeApproachDate: 1, isHazardous: -1 })
        .skip(skip)
        .limit(limit);

        let totalCount = await Asteroid.countDocuments({
            $or: [
                { 'dateRange.startDate': startDate, 'dateRange.endDate': endDate },
                { closeApproachDate: { $gte: startDate, $lte: endDate } }
            ]
        });

        // If no data found in database, try to auto-populate from NASA API
        if (totalCount === 0) {
            try {
                console.log('🔄 Database empty, auto-fetching from NASA API...');
                const response = await axios.get(NASA_API_URL, {
                    params: {
                        start_date: startDate,
                        end_date: endDate,
                        api_key: API_KEY
                    }
                });

                // Save to database
                const savedAsteroids = await extractAndSaveAsteroidData(response.data, startDate, endDate);
                console.log(`✅ Auto-populated ${savedAsteroids.length} asteroids from NASA API`);
                
                // Log the API call
                await logApiCall(startDate, endDate, true, savedAsteroids.length);
                
                // Re-query the database with the new data
                asteroids = await Asteroid.find({
                    $or: [
                        { 'dateRange.startDate': startDate, 'dateRange.endDate': endDate },
                        { closeApproachDate: { $gte: startDate, $lte: endDate } }
                    ]
                })
                .sort({ closeApproachDate: 1, isHazardous: -1 })
                .skip(skip)
                .limit(limit);

                totalCount = await Asteroid.countDocuments({
                    $or: [
                        { 'dateRange.startDate': startDate, 'dateRange.endDate': endDate },
                        { closeApproachDate: { $gte: startDate, $lte: endDate } }
                    ]
                });

            } catch (apiError) {
                console.error('❌ Auto-fetch from NASA API failed:', apiError.message);
                // Continue with empty results if API call fails
            }
        }

        // Get API call info for frontend
        const apiCallInfo = await getLastApiCallInfo();

        // Format data for frontend compatibility
        const formattedAsteroids = asteroids.map(asteroid => ({
            id: asteroid.asteroidId,
            name: asteroid.name,
            estimatedDiameter: asteroid.estimatedDiameter,
            velocity: asteroid.velocity.toString(),
            missDistance: asteroid.missDistance.toString(),
            closeApproachDate: asteroid.closeApproachDateFull || asteroid.closeApproachDate,
            isHazardous: asteroid.isHazardous,
            absoluteMagnitude: asteroid.absoluteMagnitude,
            nasaJplUrl: asteroid.nasaJplUrl,
            lastUpdated: asteroid.lastUpdated
        }));

        const sourceType = totalCount > 0 ? 'database' : 'auto-populated';

        res.json({
            success: true,
            data: formattedAsteroids,
            pagination: {
                page,
                limit,
                total: totalCount,
                pages: Math.ceil(totalCount / limit)
            },
            dateRange: `${startDate} to ${endDate}`,
            source: sourceType,
            apiCallInfo
        });

    } catch (error) {
        console.error('Error fetching asteroids from database:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch asteroid data from database',
            message: error.message
        });
    }
});

// Refresh data from NASA API (with cooldown protection)
app.post('/api/asteroids/refresh', async (req, res) => {
    try {
        const startDate = req.body.start_date || await getSetting('default_date_range.startDate', '2015-09-07');
        const endDate = req.body.end_date || await getSetting('default_date_range.endDate', '2015-09-08');

        // Check cooldown
        const apiCallInfo = await getLastApiCallInfo();
        if (!apiCallInfo.canCallNow) {
            return res.status(429).json({
                success: false,
                error: 'API call cooldown active',
                message: `Please wait ${apiCallInfo.cooldownMinutes} minutes between API calls`,
                nextAllowedCall: apiCallInfo.nextAllowed,
                lastCall: apiCallInfo.lastCall
            });
        }

        // Fetch from NASA API
        const response = await axios.get(NASA_API_URL, {
            params: {
                start_date: startDate,
                end_date: endDate,
                api_key: API_KEY
            }
        });

        // Save to database
        const asteroids = await extractAndSaveAsteroidData(response.data, startDate, endDate);
        
        // Log successful API call
        await logApiCall(startDate, endDate, true, asteroids.length);

        res.json({
            success: true,
            message: 'Data refreshed successfully',
            data: asteroids,
            total: asteroids.length,
            dateRange: `${startDate} to ${endDate}`,
            source: 'nasa_api',
            timestamp: new Date()
        });

    } catch (error) {
        console.error('Error refreshing data from NASA API:', error);
        
        // Log failed API call
        const startDate = req.body.start_date || '2015-09-07';
        const endDate = req.body.end_date || '2015-09-08';
        await logApiCall(startDate, endDate, false, 0, error);

        res.status(500).json({
            success: false,
            error: 'Failed to refresh data from NASA API',
            message: error.message
        });
    }
});

// Get API call status and cooldown info
app.get('/api/status', async (req, res) => {
    try {
        const apiCallInfo = await getLastApiCallInfo();
        const totalAsteroids = await Asteroid.countDocuments();
        const hazardousCount = await Asteroid.countDocuments({ isHazardous: true });
        
        res.json({
            success: true,
            database: {
                totalAsteroids,
                hazardousAsteroids: hazardousCount,
                safeAsteroids: totalAsteroids - hazardousCount
            },
            apiCallInfo,
            settings: {
                cooldownMinutes: await getSetting('api_cooldown_minutes', 15),
                maxRecordsPerPage: await getSetting('max_records_per_page', 50),
                autoRefreshEnabled: await getSetting('auto_refresh_enabled', true)
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get status',
            message: error.message
        });
    }
});

// Get/Update settings
app.get('/api/settings', async (req, res) => {
    try {
        const settings = await Settings.find().sort({ key: 1 });
        res.json({
            success: true,
            settings: settings.reduce((acc, setting) => {
                acc[setting.key] = {
                    value: setting.value,
                    description: setting.description,
                    updatedAt: setting.updatedAt
                };
                return acc;
            }, {})
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get settings',
            message: error.message
        });
    }
});

app.put('/api/settings/:key', async (req, res) => {
    try {
        const { key } = req.params;
        const { value, description } = req.body;
        
        const updatedSetting = await updateSetting(key, value, description);
        
        res.json({
            success: true,
            message: `Setting '${key}' updated successfully`,
            setting: updatedSetting
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to update setting',
            message: error.message
        });
    }
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📡 NASA Asteroid Tracker is ready!`);
});