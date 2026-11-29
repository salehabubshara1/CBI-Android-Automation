
const bypass = '5C73514EE7A609054D81DE61DD9CA3D6';

const sites = [
    {
        name: 'Frontgate',
        url: `https://certwcs.frontgate.com/?aka_bypass=${bypass}`
    },
    {
        name: 'Ballard Designs',
        url: `https://certwcs.ballarddesigns.com/?aka_bypass=${bypass}`
    },
    {
        name: 'Garnet Hill',
        url: `https://certwcs.garnethill.com/?aka_bypass=${bypass}`
    },
    {
        name: 'Grandin Road',
        url: `https://certwcs.grandinroad.com/?aka_bypass=${bypass}`
    }
];

module.exports = { sites };
