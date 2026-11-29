
const fs = require('fs');

class HomePage {

    constructor(page) {
        this.page = page;
    }

    // =====================================
    // COMMON METHODS
    // =====================================

    async open(url) {
        await this.page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: 60000
        });

        console.log('Website opened:', this.page.url());
    }

    async getTitle() {
        return this.page.title();
    }

    async verifyWebsite(url) {
        const expected = new URL(url).hostname;
        const actual = new URL(this.page.url()).hostname;

        if (expected !== actual) {
            throw new Error(
                `Wrong domain: expected ${expected}, got ${actual}`
            );
        }

        const title = await this.getTitle();

        if (!title.trim()) {
            throw new Error('Page title is empty');
        }

        console.log('Website verified successfully');
        console.log('Page Title:', title);
    }

    async takeScreenshot(name) {
        fs.mkdirSync('screenshots', {
            recursive: true
        });

        const fileName = name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');

        await this.page.screenshot({
            path: `screenshots/${fileName}.png`
        });

        console.log('Screenshot saved:', fileName);
    }

    // =====================================
    // SEARCH - ALL FOUR WEBSITES
    // =====================================

    async searchForProduct(productName) {

        console.log('Opening mobile search...');

        const searchInput = this.page.locator(
            'input[type="search"]:visible, ' +
            'input[placeholder*="search" i]:visible, ' +
            'input[role="searchbox"]:visible, ' +
            'input[name*="search" i]:visible, ' +
            '.header-search-form input:not([type="hidden"]):visible'
        ).first();

        // Open the search panel if necessary
        if (!(await searchInput.isVisible())) {

            const hostname = new URL(this.page.url()).hostname;
            const isGarnet = hostname.includes('garnethill.com');

            const searchButton = isGarnet
                ? this.page.locator(
                    '.c-user-profile-menu-search button:visible, ' +
                    '.c-user-profile-menu-search [role="button"]:visible, ' +
                    'button[aria-label*="search" i]:visible'
                ).first()
                : this.page.locator(
                    '.t-header__universal-search-btn:visible'
                ).first();

            await searchButton.waitFor({
                state: 'visible',
                timeout: 20000
            });

            await searchButton.click();

            console.log('Search button clicked');
        }

        // Wait for the search input
        await searchInput.waitFor({
            state: 'visible',
            timeout: 20000
        });

        // Enter product only ONCE
        await searchInput.fill(productName);

        console.log('Product entered:', productName);

        // Expected destination
        const isExpectedSearchURL = url => {
            const current = new URL(url);

            return (
                current.pathname === '/ProductSearch2' &&
                current.searchParams.get('searchTerm') === productName
            );
        };

        console.log('Submitting search...');

        // Submit only once and handle early navigation
        try {

            await searchInput.press('Enter', {
                timeout: 5000,
                noWaitAfter: true
            });

            console.log('Search Enter pressed');

        } catch (error) {

            if (!isExpectedSearchURL(this.page.url())) {
                throw error;
            }

            console.log(
                'Search navigation already occurred.'
            );
        }

        // Verify destination URL
        await this.page.waitForURL(
            isExpectedSearchURL,
            {
                timeout: 15000
            }
        );

        console.log('Search submitted successfully');
        console.log('Search URL:', this.page.url());
    }

    // =====================================
    // MOBILE MENU - ALL SITES
    // =====================================

    async openMobileMenu() {

        const hostname = new URL(this.page.url()).hostname;

        const isFrontgate = hostname.includes('frontgate.com');
        const isBallard = hostname.includes('ballarddesigns.com');
        const isGarnet = hostname.includes('garnethill.com');
        const isGrandin = hostname.includes('grandinroad.com');

        console.log('Opening mobile menu:', hostname);

        try {

            if (isBallard) {

                await this.openBallardMenu();

            } else {

                // Garnet Hill header hydration
                if (isGarnet) {

                    console.log(
                        'Waiting for Garnet Hill header...'
                    );

                    await this.page.locator(
                        '.c-user-profile-menu-search__left-icons'
                    ).first().waitFor({
                        state: 'visible',
                        timeout: 45000
                    });

                    console.log(
                        'Garnet Hill header container found'
                    );

                    await this.page.locator(
                        '.c-user-profile-menu-search__left-icons ' +
                        '.c-header-icons-skeleton'
                    ).first().waitFor({
                        state: 'hidden',
                        timeout: 30000
                    });

                    console.log(
                        'Garnet Hill header loading finished'
                    );
                }

                const menuButton = isGarnet
                    ? this.page.locator(
                        '.c-user-profile-menu-search__left-icons ' +
                        'button.header-nav-btn:visible'
                    ).first()
                    : this.page.locator(
                        '#shop-nav-button button.is__shop-menu:visible'
                    ).first();

                await menuButton.waitFor({
                    state: 'visible',
                    timeout: isGarnet ? 45000 : 20000
                });

                console.log('Menu button found');

                // Grandin Road sometimes has unstable header
                if (isGrandin) {

                    console.log(
                        'Attempting Grandin Road SHOP menu click...'
                    );

                    try {

                        await menuButton.click({
                            timeout: 8000
                        });

                        console.log(
                            'Normal Grandin Road menu click completed'
                        );

                    } catch (error) {

                        console.log(
                            'Normal menu click failed:',
                            error.message
                        );

                        const expanded = await this.page.locator(
                            '#shop-nav-button'
                        ).getAttribute('aria-expanded');

                        if (expanded !== 'true') {

                            await menuButton.click({
                                force: true,
                                timeout: 10000
                            });
                        }
                    }

                } else {

                    await menuButton.click();
                }

                console.log('Menu button clicked');

                if (isFrontgate) {

                    await this.page.locator(
                        '#shop-nav-button[aria-expanded="true"]'
                    ).waitFor({
                        state: 'attached',
                        timeout: 15000
                    });

                    await this.page.locator(
                        '.navigation-modal__class[aria-hidden="false"]'
                    ).waitFor({
                        state: 'visible',
                        timeout: 15000
                    });

                } else if (isGarnet) {

                    await this.page.locator(
                        '.c-user-profile-menu-search__left-icons ' +
                        '[aria-expanded="true"]'
                    ).first().waitFor({
                        state: 'attached',
                        timeout: 15000
                    });

                    await this.waitForVisibleNavigation();

                } else if (isGrandin) {

                    await this.page.locator(
                        '#shop-nav-button[aria-expanded="true"]'
                    ).waitFor({
                        state: 'attached',
                        timeout: 15000
                    });

                    console.log(
                        'Grandin Road SHOP button expanded'
                    );

                    await this.waitForVisibleNavigation();

                } else {

                    throw new Error(
                        `Unsupported site: ${hostname}`
                    );
                }
            }

            console.log(
                'PASS: Mobile navigation menu opened'
            );

            const siteName = hostname
                .replace('certwcs.', '')
                .replace('.com', '');

            await this.takeScreenshot(
                `${siteName}-navigation`
            );

        } catch (error) {

            console.error(
                'FAIL: Mobile navigation:',
                error.message
            );

            await this.logNavigationDebug();

            const siteName = hostname
                .replace('certwcs.', '')
                .replace('.com', '');

            await this.takeScreenshot(
                `${siteName}-navigation-error`
            ).catch(() => {});

            throw error;
        }
    }

    // =====================================
    // BALLARD MENU
    // =====================================

    async openBallardMenu() {

        console.log(
            'Waiting for Ballard Designs header...'
        );

        await this.page.locator(
            '.c-user-profile-menu-search__left-icons ' +
            '.c-header-icons-skeleton'
        ).first().waitFor({
            state: 'hidden',
            timeout: 45000
        });

        console.log('Header loading finished');

        const menuButton = this.page.locator(
            '#shop-nav-button button.t-header__menu-btn:visible'
        ).first();

        await menuButton.waitFor({
            state: 'visible',
            timeout: 15000
        });

        console.log('Ballard Menu button found');

        await menuButton.click();

        console.log('Ballard Menu button clicked');

        await this.page.locator(
            '#shop-nav-button[aria-expanded="true"]'
        ).waitFor({
            state: 'attached',
            timeout: 15000
        });

        await this.page.locator(
            '.navigation-modal__class[aria-hidden="false"]'
        ).waitFor({
            state: 'visible',
            timeout: 15000
        });

        console.log(
            'PASS: Ballard Designs navigation opened'
        );
    }

    // =====================================
    // WAIT FOR NAVIGATION
    // =====================================

    async waitForVisibleNavigation() {

        const hostname = new URL(this.page.url()).hostname;

        const isGarnet = hostname.includes('garnethill.com');

        const navigation = isGarnet
            ? this.page.locator(
                '.navigation-modal__class[aria-hidden="false"]:visible'
            ).filter({
                hasText: /Clothing|Cashmere|Bedding & Home/i
            }).first()
            : this.page.locator(
                '.m-modal-manager__open-modals:visible, ' +
                '.navigation-modal__class:visible, ' +
                '[role="dialog"]:visible'
            ).filter({
                hasText: /Furniture|Outdoor|Bed & Bath|Shop by Category/i
            }).first();

        await navigation.waitFor({
            state: 'visible',
            timeout: 15000
        });

        console.log('Navigation content visible');
    }

    // =====================================
    // NAVIGATION DEBUG
    // =====================================

    async logNavigationDebug() {

        const debug = await this.page.evaluate(() => {

            const selectors = [
                '#shop-nav-button',
                '.navigation-modal__class',
                '.m-modal-manager__open-modals',
                '[role="dialog"]',
                '.header-nav-btn',
                '.c-user-profile-menu-search__left-icons'
            ];

            const elements = selectors.flatMap(selector =>
                [...document.querySelectorAll(selector)].map(el => {

                    const rect = el.getBoundingClientRect();
                    const style = getComputedStyle(el);

                    return {
                        selector,
                        tag: el.tagName,
                        className: String(el.className),
                        expanded: el.getAttribute('aria-expanded'),
                        hidden: el.getAttribute('aria-hidden'),
                        visible:
                            rect.width > 0 &&
                            rect.height > 0 &&
                            style.display !== 'none' &&
                            style.visibility !== 'hidden',
                        text: (el.innerText || '')
                            .trim()
                            .slice(0, 200)
                    };
                })
            );

            return {
                url: location.href,
                title: document.title,
                readyState: document.readyState,
                elements
            };

        }).catch(error => ({
            error: error.message
        }));

        console.log(
            'NAVIGATION DEBUG:',
            JSON.stringify(debug, null, 2)
        );
    }

    // =====================================
    // FRONTGATE CATEGORY
    // =====================================

    async selectMobileCategory(categoryName) {

        const menu = this.page.locator(
            '.navigation-modal__class[aria-hidden="false"]'
        );

        await menu.waitFor({
            state: 'visible',
            timeout: 15000
        });

        await menu.getByText(
            'Furniture',
            { exact: true }
        ).first().click();

        console.log('Furniture submenu opened');

        const category = menu.getByText(
            categoryName,
            { exact: true }
        ).first();

        await category.waitFor({
            state: 'visible',
            timeout: 15000
        });

        const previousURL = this.page.url();

        await category.click();

        console.log(
            `${categoryName} submenu clicked`
        );

        if (this.page.url() === previousURL) {

            const links = await menu.locator(
                'a:visible'
            ).evaluateAll(elements =>
                elements.map(el => ({
                    text: (
                        el.innerText ||
                        el.textContent ||
                        ''
                    ).trim(),
                    href: el.getAttribute('href') || ''
                }))
            );

            console.log(
                'Available category links:',
                links
            );

            const slug = categoryName
                .toLowerCase()
                .replace(/\s+/g, '-');

            const matchingLink = links.find(link =>
                link.href.toLowerCase().includes(slug) &&
                (
                    /view all|shop all/i.test(link.text) ||
                    link.text.toLowerCase() ===
                        categoryName.toLowerCase()
                )
            );

            if (!matchingLink) {
                throw new Error(
                    `No View All link found for ${categoryName}`
                );
            }

            console.log(
                'Category link found:',
                matchingLink
            );

            await menu.locator(
                'a:visible'
            ).filter({
                hasText: matchingLink.text
            }).first().click();
        }

        await this.waitForCategoryURL(
            'certwcs.frontgate.com',
            '/indoor-furniture/bedroom-furnishings-storage/'
        );

        console.log(
            'PASS: Frontgate category opened'
        );

        await this.takeScreenshot(
            'frontgate-category'
        );
    }

    // =====================================
    // BALLARD CATEGORY
    // =====================================

    async selectBallardFurnitureCategory() {

        const menu = this.page.locator(
            '.navigation-modal__class[aria-hidden="false"]'
        );

        await menu.waitFor({
            state: 'visible',
            timeout: 15000
        });

        await menu.getByText(
            'Furniture',
            { exact: true }
        ).first().click();

        console.log('Furniture submenu opened');

        const viewAll = menu.locator(
            'a[href="/furniture/?index=1"]:visible'
        ).first();

        await viewAll.waitFor({
            state: 'visible',
            timeout: 15000
        });

        await viewAll.click();

        console.log('View all Furniture clicked');

        await this.waitForCategoryURL(
            'certwcs.ballarddesigns.com',
            '/furniture/'
        );

        console.log(
            'PASS: Ballard Furniture category opened'
        );

        await this.takeScreenshot(
            'ballard-furniture-category'
        );
    }

    // =====================================
    // GARNET HILL CATEGORY
    // =====================================

    async selectGarnetBeddingCategory() {

        console.log(
            'Opening Garnet Hill Bedding category...'
        );

        const menu = this.page.locator(
            '.navigation-modal__class[aria-hidden="false"]'
        );

        await menu.waitFor({
            state: 'visible',
            timeout: 15000
        });

        // Click submenu arrow, not the category link
        const beddingHomeTile = menu.locator(
            '.c-list-tile__primary[aria-label="Bedding & Home"]'
        ).first();

        await beddingHomeTile.waitFor({
            state: 'visible',
            timeout: 15000
        });

        console.log('Bedding & Home tile found');

        const submenuArrow = beddingHomeTile.locator(
            '.c-list-tile__action'
        );

        await submenuArrow.waitFor({
            state: 'visible',
            timeout: 15000
        });

        await submenuArrow.click({
            timeout: 10000
        });

        console.log('Bedding & Home submenu opened');

        // Find All Bedding
        const allBeddingSelector =
            '.navigation-modal__class[aria-hidden="false"] ' +
            'a[href="/bedding-home/bedding/?index=1"]:visible';

        const allBedding = this.page.locator(
            allBeddingSelector
        ).first();

        await allBedding.waitFor({
            state: 'visible',
            timeout: 15000
        });

        console.log('All Bedding link found');

        try {

            await allBedding.click({
                timeout: 8000
            });

            console.log(
                'Normal All Bedding click completed'
            );

        } catch (error) {

            const current = new URL(this.page.url());

            const alreadyNavigated =
                current.pathname.replace(/\/$/, '') ===
                    '/bedding-home/bedding' &&
                current.searchParams.get('index') === '1';

            if (!alreadyNavigated) {

                console.log(
                    'Retrying All Bedding navigation:',
                    error.message
                );

                const retryLink = this.page.locator(
                    allBeddingSelector
                ).first();

                await retryLink.waitFor({
                    state: 'visible',
                    timeout: 10000
                });

                await retryLink.click({
                    timeout: 10000
                });
            }
        }

        await this.waitForCategoryURL(
            'certwcs.garnethill.com',
            '/bedding-home/bedding/'
        );

        const finalURL = new URL(this.page.url());

        if (
            finalURL.pathname.replace(/\/$/, '') !==
                '/bedding-home/bedding' ||
            finalURL.searchParams.get('index') !== '1'
        ) {
            throw new Error(
                `Incorrect Garnet Hill category: ${finalURL.href}`
            );
        }

        console.log(
            'PASS: Garnet Hill Bedding category opened'
        );

        await this.takeScreenshot(
            'garnet-hill-bedding-category'
        );
    }

    // =====================================
    // GRANDIN ROAD CATEGORY
    // =====================================

    async selectGrandinFurnitureCategory() {

        const menu = this.page.locator(
            '.navigation-modal__class:visible, ' +
            '[role="dialog"]:visible'
        ).filter({
            hasText: /Furniture/i
        }).first();

        await menu.waitFor({
            state: 'visible',
            timeout: 15000
        });

        await menu.getByText(
            'Furniture',
            { exact: true }
        ).first().click();

        console.log('Furniture submenu opened');

        const viewAll = menu.locator(
            'a[href="/indoor-furniture/?index=1"]:visible'
        ).first();

        await viewAll.waitFor({
            state: 'visible',
            timeout: 15000
        });

        await viewAll.click();

        console.log('View all Furniture clicked');

        await this.waitForCategoryURL(
            'certwcs.grandinroad.com',
            '/indoor-furniture/'
        );

        console.log(
            'PASS: Grandin Road Furniture category opened'
        );

        await this.takeScreenshot(
            'grandin-road-furniture-category'
        );
    }

    // =====================================
    // COMMON CATEGORY URL VERIFICATION
    // =====================================

    async waitForCategoryURL(hostname, pathname) {

        const expectedPath = pathname.replace(/\/$/, '');

        let actualURL = '';

        const deadline = Date.now() + 30000;

        while (Date.now() < deadline) {

            actualURL = this.page.url();

            const current = new URL(actualURL);

            if (
                current.hostname === hostname &&
                current.pathname.replace(/\/$/, '') ===
                    expectedPath &&
                current.searchParams.get('index') === '1'
            ) {

                console.log(
                    'Category URL verified:',
                    actualURL
                );

                return;
            }

            await this.page.waitForTimeout(300);
        }

        throw new Error(
            `Wrong category URL. Expected ` +
            `${hostname}${pathname}?index=1, ` +
            `got ${actualURL}`
        );
    }
}

module.exports = HomePage;
