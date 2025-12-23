import * as THREE from 'three';

class MyBookshelf extends THREE.Group {
    constructor(app) {
        super();
        this.app = app;
        this.type = 'Group';

        this.shelfTexture = null;

        this.shelfMaterial = null;
        this.diffuseColor = 0x876856; 
        this.specularColor = 0x000000; 
        this.shininess = 90; 

        this.buildShelf();
        this.loadTexture();
    }

    loadTexture() {
                const textureLoader = new THREE.TextureLoader();
                this.shelfTexture = textureLoader.load(
                    'textures/wood.png',
                    (texture) => {
                        this.shelfTexture.wrapS = THREE.MirroredRepeatWrapping;
                        this.shelfTexture.wrapT = THREE.MirroredRepeatWrapping;
                        this.shelfTexture.repeat.set(1, 1);
                        this.buildShelf();
                    },
                    undefined,
                    (error) => {
                        console.warn('Wood texture not found, building shelf with default material');
                        this.buildShelf();
                    }
                );
            }

    buildShelf() {
        this.shelfMaterial = new THREE.MeshPhongMaterial({ 
                    color: this.diffuseColor, 
                    map: this.shelfTexture,
                    specular: this.specularColor, 
                    roughness: 0.3,
                    metalness: 0.0,
                    emissive: "#000000", 
                    shininess: this.shininess 
                });

        const width = 2;
        const height = 3;
        const depth = 0.4;
        const shelfThickness = 0.05;
        const numShelves = 5;

        const backGeometry = new THREE.BoxGeometry(width, height, 0.02);
        const backPanel = new THREE.Mesh(backGeometry, this.shelfMaterial);
        backPanel.position.z = -depth / 2;
        this.add(backPanel);

        const sideGeometry = new THREE.BoxGeometry(shelfThickness, height, depth);
        const leftSide = new THREE.Mesh(sideGeometry, this.shelfMaterial);
        leftSide.position.x = -width / 2 + shelfThickness / 2;
        this.add(leftSide);

        const rightSide = new THREE.Mesh(sideGeometry, this.shelfMaterial);
        rightSide.position.x = width / 2 - shelfThickness / 2;
        this.add(rightSide);

        const shelfGeometry = new THREE.BoxGeometry(width, shelfThickness, depth);
        for (let i = 0; i < numShelves; i++) {
            const shelf = new THREE.Mesh(shelfGeometry, this.shelfMaterial);
            const yPos = -height / 2 + (i * height / (numShelves - 1));
            shelf.position.y = yPos;
            this.add(shelf);

            //books to shelf
            if (i < numShelves - 1) {
                this.addBooksToShelf(yPos + shelfThickness / 2, width, depth);
            }
        }
    }

    addBooksToShelf(yPos, shelfWidth, shelfDepth) {
        const numBooks = Math.floor(Math.random() * 5) + 15; 
        const bookColors = [0xFF6B6B, 0x4ECDC4, 0x45B7D1, 0xFFA07A, 0x98D8C8, 
                           0xF7DC6F, 0xBB8FCE, 0x85C1E2, 0xF8B739, 0x52B788];
        
        let currentX = -shelfWidth / 2 + 0.1;
        
        for (let i = 0; i < numBooks; i++) {
            const bookWidth = Math.random() * 0.08 + 0.04; 
            const bookHeight = Math.random() * 0.3 + 0.25; 
            const bookDepth = Math.random() * 0.05 + 0.15; 
            
            const bookMaterial = new THREE.MeshPhongMaterial({
                color: bookColors[Math.floor(Math.random() * bookColors.length)],
                specular: 0x222222,
                shininess: 10
            });
            
            const bookGeometry = new THREE.BoxGeometry(bookWidth, bookHeight, bookDepth);
            const book = new THREE.Mesh(bookGeometry, bookMaterial);
            
            const tilt = (Math.random() - 0.5) * 0.15;
            book.rotation.z = tilt;
            
            book.position.x = currentX + bookWidth / 2;
            book.position.y = yPos + bookHeight / 2;
            book.position.z = (Math.random() - 0.5) * 0.05; 
            
            this.add(book);
            
            currentX += bookWidth + 0.02;
            
            if (currentX > shelfWidth / 2 - 0.1) break;
        }
    }
}

export { MyBookshelf };