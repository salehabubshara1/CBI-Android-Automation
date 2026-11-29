
const {
    test,
    expect,
    _android: android
} = require('@playwright/test');

const { sites } = require('../config/sites');
const HomePage = require('../pages/HomePage');
const fs = require('fs');

let device;
let context;

test.setTimeout(120000);

// =====================================
// REAL ANDROID SETUP
// =====================================

test.beforeAll(async () => {
    console.log('Searching for Android device...');

    const devices = await android.devices();

    if (devices.length === 0) {
        throw new Error(
            'No real Android device connected. Check ADB.'
        );
    }

    device = devices[0];

    console.log('Connected to:', device.model());
    console.log('Device serial:', device.serial());

    await device.shell('am force-stop com.android.chrome');

    context = await device.launchBrowser();

    fs.mkdirSync('screenshots', {
        recursive: true
    });

    console.log('Real Android Chrome launched');
});

test.afterAll(async () => {
    if (context) {
        await context.close();
    }

    if (device) {
        await device.close();
    }

    console.log('Android connection closed');
});

// =====================================
// HELPERS
// =====================================

async function runOnAndroid(site, action) {
    if (!context) {
        throw new Error('Android browser context unavailable');
    }

    const page = await context.newPage();
    const homePage = new HomePage(page);

    try {
        await action(page, homePage, site);
    } catch (error) {
        console.error(
            `FAIL: ${site.name}`,
            error.message
        );

        const fileName = site.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');

        await page.screenshot({
            path: `screenshots/${fileName}-test-error.png`
        }).catch(() => {});

        throw error;

    } finally {
        await page.close().catch(() => {});
    }
}

function findSite(name) {
    const site = sites.find(item => item.name === name);

    if (!site) {
        throw new Error(`Site not configured: ${name}`);
    }

    return site;
}

function verifyCategoryURL(page, site, pathname) {
    const url = new URL(page.url());

    expect(url.hostname)
        .toBe(new URL(site.url).hostname);

    expect(url.pathname.replace(/\/$/, ''))
        .toBe(pathname.replace(/\/$/, ''));

    expect(url.searchParams.get('index'))
        .toBe('1');
}

// =====================================
// 1. HOMEPAGE - ALL 4 SITES
// =====================================

for (const site of sites) {

    test(
        `${site.name} - Verify Homepage on Real Android`,
        async () => {

            await runOnAndroid(site, async (page, homePage) => {
                console.log(
                    '\nTesting Homepage:', site.name
                );

                await homePage.open(site.url);

                await homePage.verifyWebsite(site.url);

                const title = await homePage.getTitle();

                expect(title.trim().length).toBeGreaterThan(0);

                expect(new URL(page.url()).hostname)
                    .toBe(new URL(site.url).hostname);

                await homePage.takeScreenshot(site.name);

                console.log(
                    `PASS: ${site.name} Homepage`
                );
            });
        }
    );
}

// =====================================
// 2. PRODUCT SEARCH - ALL 4 SITES
// =====================================

for (const site of sites) {

    test(
        `${site.name} - Search for Product on Real Android`,
        async () => {

            await runOnAndroid(site, async (page, homePage) => {
                const productName = 'pillow';

                console.log(
                    `\nTesting Search on ${site.name}...`
                );

                await homePage.open(site.url);

                await homePage.searchForProduct(productName);

                await expect.poll(() => {
                    const url = new URL(page.url());

                    return url.searchParams.get('searchTerm');
                }, {
                    timeout: 30000
                }).toBe(productName);

                const resultURL = new URL(page.url());

                expect(resultURL.hostname)
                    .toBe(new URL(site.url).hostname);

                expect(resultURL.pathname)
                    .toBe('/ProductSearch2');

                await expect(
                    page.locator('body')
                ).toBeVisible();

                if (site.name === 'Frontgate') {
                    await expect(
                        page.getByText(
                            /Search Results For:/i
                        ).first()
                    ).toBeVisible({
                        timeout: 15000
                    });
                }

                await homePage.takeScreenshot(
                    `${site.name}-search-results`
                );

                console.log(
                    'Search URL:', page.url()
                );

                console.log(
                    `PASS: ${site.name} Search`
                );
            });
        }
    );
}

// =====================================
// 3. MOBILE MENU - ALL 4 SITES
// =====================================

for (const site of sites) {

    test(
        `${site.name} - Open Mobile Navigation on Real Android`,
        async () => {

            await runOnAndroid(site, async (page, homePage) => {
                console.log(
                    `\nTesting Mobile Navigation: ${site.name}`
                );

                await homePage.open(site.url);

                await homePage.openMobileMenu();

                expect(new URL(page.url()).hostname)
                    .toBe(new URL(site.url).hostname);

                if (site.name === 'Frontgate') {
                    await expect(
                        page.locator('#shop-nav-button')
                    ).toHaveAttribute(
                        'aria-expanded',
                        'true'
                    );
                }

                console.log(
                    `PASS: ${site.name} Mobile Navigation`
                );
            });
        }
    );
}

// =====================================
// 4. FRONTGATE CATEGORY
// =====================================

test(
    'Frontgate - Navigate to Category on Real Android',
    async () => {

        const site = findSite('Frontgate');

        await runOnAndroid(site, async (page, homePage) => {
            console.log(
                '\nTesting Frontgate Category Navigation...'
            );

            await homePage.open(site.url);

            await homePage.openMobileMenu();

            await homePage.selectMobileCategory('Bedroom');

            verifyCategoryURL(
                page,
                site,
                '/indoor-furniture/bedroom-furnishings-storage/'
            );

            console.log(
                'PASS: Frontgate Category Navigation'
            );
        });
    }
);

// =====================================
// DISCOVERY HELPER
// =====================================

async function inspectCategory(
    page,
    homePage,
    site,
    categoryName,
    logLabel,
    screenshotName
) {
    await homePage.open(site.url);
    await homePage.openMobileMenu();

    const hostname = new URL(page.url()).hostname;

    const menu = hostname.includes('grandinroad.com')
        ? page.locator(
            '.navigation-modal__class:visible, ' +
            '[role="dialog"]:visible'
        ).filter({
            hasText: /Furniture/i
        }).first()
        : page.locator(
            '.navigation-modal__class[aria-hidden="false"]'
        );

    await menu.waitFor({
        state: 'visible',
        timeout: 15000
    });

    await menu.getByText(
        categoryName,
        { exact: true }
    ).first().click();

    console.log(`${categoryName} clicked`);

    // Wait for the actual category links, not just any link.
    const expectedLink = {
        'Ballard Designs': '/furniture/?index=1',
        'Garnet Hill': '/bedding-home/bedding/?index=1',
        'Grandin Road': '/indoor-furniture/?index=1'
    }[site.name];

    await menu.locator(
        `a[href="${expectedLink}"]:visible`
    ).first().waitFor({
        state: 'visible',
        timeout: 15000
    });

    const categories = await menu.locator(
        'a:visible, [role="link"]:visible'
    ).evaluateAll(elements => {
        return elements.map(el => ({
            text: (
                el.innerText ||
                el.textContent ||
                el.getAttribute('aria-label') ||
                ''
            ).trim(),
            href: el.getAttribute('href'),
            ariaLabel: el.getAttribute('aria-label')
        })).filter(item => item.text);
    });

    console.log(
        logLabel,
        JSON.stringify(categories, null, 2)
    );

    await homePage.takeScreenshot(screenshotName);

    console.log(`PASS: ${site.name} Category Inspection`);
}

// =====================================
// 5. BALLARD CATEGORY INSPECTION
// =====================================

test(
    'Ballard Designs - Inspect Furniture Categories on Real Android',
    async () => {

        const site = findSite('Ballard Designs');

        await runOnAndroid(site, async (page, homePage) => {
            await inspectCategory(
                page,
                homePage,
                site,
                'Furniture',
                'BALLARD FURNITURE CATEGORIES:',
                'ballard-furniture-categories'
            );
        });
    }
);

// =====================================
// 6. BALLARD CATEGORY NAVIGATION
// =====================================

test(
    'Ballard Designs - Navigate to Category on Real Android',
    async () => {

        const site = findSite('Ballard Designs');

        await runOnAndroid(site, async (page, homePage) => {
            console.log(
                '\nTesting Ballard Category Navigation...'
            );

            await homePage.open(site.url);
            await homePage.openMobileMenu();

            await homePage.selectBallardFurnitureCategory();

            verifyCategoryURL(
                page,
                site,
                '/furniture/'
            );

            console.log(
                'PASS: Ballard Category Navigation'
            );
        });
    }
);

// =====================================
// 7. GARNET HILL CATEGORY INSPECTION
// =====================================

test(
    'Garnet Hill - Inspect Bedding & Home Categories on Real Android',
    async () => {

        const site = findSite('Garnet Hill');

        await runOnAndroid(site, async (page, homePage) => {
            await inspectCategory(
                page,
                homePage,
                site,
                'Bedding & Home',
                'GARNET HILL BEDDING CATEGORIES:',
                'garnet-hill-bedding-categories'
            );
        });
    }
);

// =====================================
// 8. GARNET HILL CATEGORY NAVIGATION
// =====================================

test(
    'Garnet Hill - Navigate to Category on Real Android',
    async () => {

        const site = findSite('Garnet Hill');

        await runOnAndroid(site, async (page, homePage) => {
            console.log(
                '\nTesting Garnet Hill Category Navigation...'
            );

            await homePage.open(site.url);
            await homePage.openMobileMenu();

page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) {
        console.log('NAVIGATION EVENT:', frame.url());
    }
});

page.on('response', response => {
    const url = response.url();

    if (
        url.includes('/bedding-home/bedding') ||
        url.includes('/bedding-home/all-home')
    ) {
        console.log(
            'CATEGORY RESPONSE:',
            response.status(),
            url
        );
    }
});

page.on('pageerror', error => {
    console.log('PAGE ERROR:', error.message);
});


           
await homePage.selectGarnetBeddingCategory();


await page.waitForLoadState('domcontentloaded', {
    timeout: 15000
}).catch(() => {
    console.log('DOM content loaded state timed out');
});

const finalURL = new URL(page.url());

console.log('FINAL GARNET HILL URL:', finalURL.href);
console.log('FINAL PATHNAME:', finalURL.pathname);
console.log(
    'PAGE TITLE:',
    await page.title()
);


expect(finalURL.hostname)
    .toBe('certwcs.garnethill.com');

await page.screenshot({
    path: 'screenshots/garnet-hill-final-category.png'
});


expect(finalURL.pathname.replace(/\/$/, ''))
    .toBe('/bedding-home/bedding');

expect(finalURL.searchParams.get('index'))
    .toBe('1');


            console.log(
                'PASS: Garnet Hill Category Navigation'
            );
        });
    }
);

// =====================================
// 9. GRANDIN ROAD CATEGORY INSPECTION
// =====================================

test(
    'Grandin Road - Inspect Furniture Categories on Real Android',
    async () => {

        const site = findSite('Grandin Road');

        await runOnAndroid(site, async (page, homePage) => {
            await inspectCategory(
                page,
                homePage,
                site,
                'Furniture',
                'GRANDIN ROAD FURNITURE CATEGORIES:',
                'grandin-road-furniture-categories'
            );
        });
    }
);



test(
    'Grandin Road - Navigate to Category on Real Android',
    async () => {

        const site = findSite('Grandin Road');

        await runOnAndroid(site, async (page, homePage) => {
            console.log(
                '\nTesting Grandin Road Category Navigation...'
            );

            await homePage.open(site.url);
            await homePage.openMobileMenu();

            await homePage.selectGrandinFurnitureCategory();

            verifyCategoryURL(
                page,
                site,
                '/indoor-furniture/'
            );

            console.log(
                'PASS: Grandin Road Category Navigation'
            );
        });
    }
);

