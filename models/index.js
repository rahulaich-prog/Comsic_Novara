const mongoose = require('mongoose');

// Asteroid Schema
const asteroidSchema = new mongoose.Schema({
    asteroidId: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    estimatedDiameter: {
        min: { type: Number, default: 0 },
        max: { type: Number, default: 0 }
    },
    velocity: {
        type: Number,
        default: 0
    },
    missDistance: {
        type: Number,
        default: 0
    },
    closeApproachDate: {
        type: String,
        required: true
    },
    closeApproachDateFull: {
        type: String
    },
    isHazardous: {
        type: Boolean,
        default: false
    },
    absoluteMagnitude: {
        type: Number
    },
    nasaJplUrl: {
        type: String
    },
    // Metadata
    dateRange: {
        startDate: String,
        endDate: String
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    },
    source: {
        type: String,
        enum: ['NASA_API', 'MANUAL'],
        default: 'NASA_API'
    }
}, {
    timestamps: true
});

// API Call Log Schema for cooldown management
const apiCallLogSchema = new mongoose.Schema({
    endpoint: {
        type: String,
        required: true
    },
    parameters: {
        startDate: String,
        endDate: String
    },
    timestamp: {
        type: Date,
        default: Date.now
    },
    success: {
        type: Boolean,
        default: true
    },
    recordsUpdated: {
        type: Number,
        default: 0
    },
    error: {
        type: String
    }
}, {
    timestamps: true
});

// Settings Schema for customization
const settingsSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true
    },
    value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    description: {
        type: String
    },
    updatedBy: {
        type: String,
        default: 'system'
    }
}, {
    timestamps: true
});

// Create models
const Asteroid = mongoose.model('Asteroid', asteroidSchema);
const ApiCallLog = mongoose.model('ApiCallLog', apiCallLogSchema);
const Settings = mongoose.model('Settings', settingsSchema);

// Database connection function
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI);
        console.log(`🗄️  MongoDB Connected: ${conn.connection.host}`);
        
        // Initialize default settings
        await initializeSettings();
        
    } catch (error) {
        console.error('❌ MongoDB connection error:', error.message);
        process.exit(1);
    }
};

// Initialize default settings
const initializeSettings = async () => {
    const defaultSettings = [
        {
            key: 'api_cooldown_minutes',
            value: parseInt(process.env.API_COOLDOWN_MINUTES) || 15,
            description: 'Cooldown period between NASA API calls (minutes)'
        },
        {
            key: 'cache_duration_minutes', 
            value: parseInt(process.env.DEFAULT_CACHE_DURATION) || 60,
            description: 'Cache duration for asteroid data (minutes)'
        },
        {
            key: 'default_date_range',
            value: {
                startDate: process.env.DEFAULT_START_DATE || '2015-09-07',
                endDate: process.env.DEFAULT_END_DATE || '2015-09-08'
            },
            description: 'Default date range for asteroid queries'
        },
        {
            key: 'auto_refresh_enabled',
            value: true,
            description: 'Enable automatic data refresh'
        },
        {
            key: 'max_records_per_page',
            value: 50,
            description: 'Maximum asteroid records to display per page'
        }
    ];

    for (const setting of defaultSettings) {
        await Settings.findOneAndUpdate(
            { key: setting.key },
            setting,
            { upsert: true, setDefaultsOnInsert: true }
        );
    }
};

// Helper function to get setting value
const getSetting = async (key, defaultValue = null) => {
    try {
        const setting = await Settings.findOne({ key });
        return setting ? setting.value : defaultValue;
    } catch (error) {
        console.error(`Error getting setting ${key}:`, error);
        return defaultValue;
    }
};

// Helper function to update setting
const updateSetting = async (key, value, description = '') => {
    try {
        return await Settings.findOneAndUpdate(
            { key },
            { value, description, updatedBy: 'user' },
            { upsert: true, new: true }
        );
    } catch (error) {
        console.error(`Error updating setting ${key}:`, error);
        throw error;
    }
};

module.exports = {
    Asteroid,
    ApiCallLog,  
    Settings,
    connectDB,
    getSetting,
    updateSetting
};