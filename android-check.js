
const { _android: android } = require('playwright');
const { sites } = require('./config/sites');
const HomePage = require('./pages/HomePage');

(async () => {

    console.log('1. Searching for Android devices...');

    const devices = await android.devices();

    if (devices.length === 0) {
        throw new Error('No Android device found');
    }

    const device = devices[0];

    let context;
    let passed = 0;
    let failed = 0;

    try {

        console.log('2. Connected to:', device.model());

        console.log('3. Stopping old Chrome...');
        await device.shell('am force-stop com.android.chrome');

        console.log('4. Launching Chrome...');
        context = await device.launchBrowser();

        console.log('5. Chrome launched successfully');

        // Create a new browser page
        const page = await context.newPage();

        // Initialize Page Object Model
        const homePage = new HomePage(page);

     
        for (const site of sites) {

            console.log('\n---------------------------');
            console.log('Testing:', site.name);
            console.log('---------------------------');

            try {

              
                await homePage.open(site.url);

                console.log('Page URL:', page.url());

               
                await homePage.verifyWebsite(site.url);

          
                await homePage.takeScreenshot(site.name);

                console.log('Screenshot saved');

                
                await page.waitForTimeout(5000);

                passed++;

                console.log('PASS:', site.name);

            } catch (error) {

                failed++;

                console.error('FAIL:', site.name);
                console.error('Error:', error.message);

            }
        }

  
        console.log('\n==========================');
        console.log('CBI Android Test Completed');
        console.log('==========================');

        console.log('Total Sites:', sites.length);
        console.log('Passed:', passed);
        console.log('Failed:', failed);

        console.log('==========================');

        if (failed > 0) {
            process.exitCode = 1;
        }

    } catch (error) {

        console.error('AUTOMATION ERROR:', error);
        process.exitCode = 1;

    } finally {

        if (context) {
            await context.close();
        }

        await device.close();

        console.log('Android connection closed');
    }

})().catch(error => {

    console.error('FATAL ERROR:', error);
    process.exitCode = 1;

});
