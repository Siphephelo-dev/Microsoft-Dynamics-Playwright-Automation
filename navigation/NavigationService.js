const { MenuRegistry } = require('./MenuRegistry');

class NavigationService {

    constructor(navigation) {
        this.navigation = navigation;
    }

    async open(pageName) {

        const page = MenuRegistry[pageName];

        if (!page) {

            throw new Error(
                `Navigation page '${pageName}' not found in MenuRegistry`
            );
        }

        await this.navigation.directUrl(
            page.menuItem
        );
    }
}

module.exports = { NavigationService };