import WebGLRenderer from "../../libs/WebGLRenderer.js";
import InputManager from "../../libs/InputManager.js";
import StateMachine, { State } from "../../libs/StateMachine.js";
import Counter from "../../libs/Counter.js";
import Color from "../../libs/Color.js";
import V3 from "../../libs/V3.js";

/** @typedef {import('./types.js').StateParams} StateParams */

class Grid {
    /** @type {WebGLRenderer} */
    renderer;
    position = V3.zero;
    scale = V3.one;
    rotation = 0;
    /** @type {V3[]} */
    rows = [];
    constructor(renderer, axisCount,ringCount = 1) {
        this.renderer = renderer;

        this.type = 'radial';
        this.axisCount = axisCount;
        this.ringCount = ringCount;

    }
    init() {
        if(this.type === 'radial') {
            for(let y=0;y<this.ringCount;y++) {
                this.rows[y] = [];
                for(let x=0;x<this.axisCount;x++) {
                    let ang = 2 * Math.PI * x/this.axisCount;
                    let pt = V3.zero;
                    pt = pt.add(new V3(
                        y * Math.cos(ang),
                        -y * Math.sin(ang)
                    ));

                    this.rows[y][x] = {
                        point: pt,
                        size: 3,
                        color: Color.white
                    }
                }
            }
        }
        return this;
    }
    setPosition(position) {
        this.position = position;
        return this;
    }
    setScale(scale) {
        this.scale = scale;
        return this;
    }
    setRotation(rotation) {
        this.rotation = rotation;
        return this;
    }
    draw(params = {}) {
        params.width = params.width || 0;
        for(let y=0;y<this.ringCount;y++) {
            for(let x=0;x<this.axisCount;x++) {
                let pt = this.rows[y][x];
                let transformedPoint = this.projectPoint(pt.point);

                this.renderer.fillCircle(
                    transformedPoint,
                    pt.size + params.width,
                    {
                        color: pt.color
                    }
                );
            }
        }
    }
    /**
     * 
     * @param {V3} position 
     * @param {Number} maxReach 
     * @returns 
     */
    getClosestPoint(position, maxReach = 10) {
        var minIdx = new V3(-1,-1);
        var minDist = -1
        for(let y=0;y<this.ringCount;y++) {
            for(let x=0;x<this.axisCount;x++) {
                
                let pt = this.rows[y][x];
                /** @type {V3} */
                let transformedPoint = this.projectPoint(pt.point);

                let dist = transformedPoint.sub(position).mag();
                if(dist>maxReach) continue;

                if(minDist===-1 || minDist>=dist) {
                    minIdx = new V3(x,y);
                    minDist = dist;
                }
            }
        }
        return minIdx
    }
    projectPoint(point) {
        return point.mult(this.scale).rot(this.rotation,'Z').add(this.position);
    }
    drawHoverPoint(idx,params) {
        if(idx.y<0 || idx.x<0) return;
        let pt = this.rows[idx.y][idx.x];
        let transformedPoint = this.projectPoint(pt.point);
        this.renderer.fillCircle(
            transformedPoint,
            2 * pt.size + params.width,
            {
                ...params
            }
        );
    }
    getPointData(idx) {
        if(!this.rows[idx.y]) return null;
        let pt1 = this.rows[idx.y][idx.x];

        if(!pt1) return null;
        return pt1;
    }
    alterPoint(idx,params) {
        if(!this.rows[idx.y]) return;
        let pt1 = this.rows[idx.y][idx.x];

        if(!pt1) return;
        if(params.size) pt1.size = params.size;

        this.rows[idx.y][idx.x] = pt1;
        return this.rows[idx.y][idx.x];
    }
    alterAllPoints(params) {
        for(let y=0;y<this.ringCount;y++) {
            for(let x=0;x<this.axisCount;x++) {
                this.alterPoint(new V3(x,y),params);
            }
        }
    }
    /**
     * 
     * @param {V3} idx1 
     * @param {V3} idx2 
     * @param {*} params 
     */
    drawLink(idx1,idx2,params) {
        params.width = params.width || 0;

        if(
            [idx1.x,idx1.y,idx2.x,idx2.y]
            .some(num=>num===-1)
        ) return;
        let pt1 = this.rows[idx1.y][idx1.x];
        let transformedPoint1 = this.projectPoint(pt1.point);
        
        let pt2 = this.rows[idx2.y][idx2.x];
        let transformedPoint2 = this.projectPoint(pt2.point);

        this.renderer.fillCircle(
            transformedPoint1,
            pt1.size + params.width,
            params
        );
        this.renderer.fillLine(
            transformedPoint1,
            transformedPoint2,
            {
                ...params,
                width: 2 * (pt1.size + params.width),
                endWidth: 2 * (pt2.size + params.width)
            }
        );
        this.renderer.fillCircle(
            transformedPoint2,
            pt2.size + params.width,
            params
        );
    }
    drawLinkedPoints(arr, params) {
        let len = arr.length;
        if(len<1) return;

        let prev = arr[0];
        let curr;
        for(let i=1;i<len;i++) {
            curr = arr[i];

            this.drawLink(
                prev,
                curr,
                params
            );
            prev = curr;
        }
    }
}

export default class GlyphRenderer {
    /** @type {WebGLRenderer} */
    webGLRenderer;
    /** @type {InputManager} */
    inputManager;
    /** @type {StateMachine} */
    stateMachine;
    /** @type {V3} */
    hoverPointBuffer;
    /** @type {Counter} */
    debounceTimer;
    /** @type {Object<string, V3[]>} */
    savedGlyphs = {
        " ": {
            "path":[]
        },
        "#": {
            "path":[
                new V3(5,1,0),
                new V3(2,1,0),
                new V3(3,1,0),
                new V3(0,1,0),
                new V3(1,1,0),
                new V3(4,1,0),
                new V3(5,1,0),
                new V3(0,1,0),
                new V3(1,1,0),
                new V3(2,1,0),
                new V3(3,1,0),
                new V3(4,1,0),
            ]
        },
        "*": {
            "path": [
                new V3(1,1,0),
                new V3(5,0,0),
                new V3(2,1,0),
                new V3(5,0,0),
                new V3(3,1,0),
                new V3(5,0,0),
                new V3(4,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
            ]
        },
        "a": {
            "path": [
                new V3(2,1,0),
                new V3(1,1,0),
                new V3(0,1,0),
            ]
        },
        "b": {
            "path": [
                new V3(1,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
            ]
        },
        "c": {
            "path": [
                new V3(0,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
            ]
        },
        "d": {
            "path": [
                new V3(1,1,0),
                new V3(5,0,0),
                new V3(3,1,0),
            ]
        },
        "e": {
            "path": [
                new V3(1,1,0),
                new V3(2,1,0),
                new V3(3,1,0),
                new V3(4,1,0),
            ]
        },
        "f": {
            "path": [
                new V3(4,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
            ]
        },
        "g": {
            "path": [
                new V3(2,1,0),
                new V3(5,0,0),
                new V3(3,1,0),
                new V3(5,0,0),
                new V3(4,1,0),
            ]
        },
        "h": {
            "path": [
                new V3(4,1,0),
                new V3(1,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
            ]
        },
        "i": {
            "path": [
                new V3(3,1,0),
                new V3(2,1,0),
            ]
        },
        "j": {
            "path": [
                new V3(3,1,0),
                new V3(5,0,0),
                new V3(4,1,0),
                new V3(1,1,0),
            ]
        },
        "k": {
            "path": [
                new V3(1,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
            ]
        },
        "l": {
            "path": [
                new V3(1,1,0),
                new V3(4,1,0),
            ]
        },
        "m": {
            "path": [
                new V3(3,1,0),
                new V3(5,0,0),
                new V3(4,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
            ]
        },
        "n": {
            "path": [
                new V3(4,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
            ]
        },
        "o": {
            "path": [
                new V3(0,1,0),
                new V3(1,1,0),
                new V3(2,1,0),
                new V3(3,1,0),
                new V3(4,1,0),
                new V3(5,1,0),
            ]
        },
        "p": {
            "path": [
                new V3(4,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
            ]
        },
        "q": {
            "path": [
                new V3(4,1,0),
                new V3(5,0,0),
                new V3(2,1,0),
            ]
        },
        "r": {
            "path": [
                new V3(1,1,0),
                new V3(4,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
            ]
        },
        "s": {
            "path": [
                new V3(3,1,0),
                new V3(5,0,0),
                new V3(4,1,0),
                new V3(1,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
            ]
        },
        "t": {
            "path": [
                new V3(2,1,0),
                new V3(5,0,0),
                new V3(4,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
            ]
        },
        "u": {
            "path": [
                new V3(3,1,0),
                new V3(4,1,0),
                new V3(5,1,0),
            ]
        },
        "v": {
            "path": [
                new V3(2,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
            ]
        },
        "w": {
            "path": [
                new V3(2,1,0),
                new V3(5,0,0),
                new V3(1,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
            ]
        },
        "x": {
            "path": [
                new V3(2,1,0),
                new V3(5,0,0),
                new V3(3,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
            ]
        },
        "y": {
            "path": [
                new V3(2,1,0),
                new V3(5,0,0),
                new V3(0,1,0),
                new V3(3,1,0),
            ]
        },
        "z": {
            "path": [
                new V3(2,1,0),
                new V3(5,0,0),
                new V3(1,1,0),
                new V3(4,1,0),
                new V3(5,0,0),
                new V3(5,1,0),
            ]
        },
    };

    linkedPoints = [];
    constructor(){
        console.log('Hello, GlyphRenderer!');

        this.webGLRenderer = new WebGLRenderer('canvas',new V3(1920,1080,1000).scale(0.75));
        this.inputManager = new InputManager('canvas');

        this.frameCounter = new Counter(0);
        this.debounceTimer = new Counter(10);
        this.hoverPointBuffer = new V3(-1,-1);

        this.linkColor = Color.HSLToRGB(160,.75,.5);
        this.gridScale = V3.one.scale(50);

        this.grid = new Grid(this.webGLRenderer,6,2)
            .setPosition(new V3(100,100))
            .setScale(this.gridScale)
            .setRotation(30)
        ;
        this.grid.init();

        this.createStateMachine();
        this.stateMachine.init();

        window.addEventListener('beforeunload',()=>{
            this.webGLRenderer.destroy();
        });
    }
    loop(dt, frame = 0) {
        let ms = Date.now()
        
        this.run();
        this.draw();

        let newDt = Date.now() - ms;
        //console.log(`FPS: ${1000 / newDt}`);
        
        // Clear scroll after using
        this.inputManager.mouse.scrollDelta = 0;

        requestAnimationFrame(()=>{
            this.loop(
                newDt,
                frame+1
            );
        });
    }
    async load(){
        await this.webGLRenderer.load();
    }
    run(){
        this.frameCounter.count();
        this.stateMachine.run();
    }
    createStateMachine() {
        /** @type {GlyphRenderer} */
        let glyphRenderer = this;

        let create = new State({
            name: 'create',
            inputManager: this.inputManager,
            renderer: this.webGLRenderer,
            init(params){
                this.glyphRenderer = glyphRenderer;
                
                this.hoverPoint = new V3(-1,-1);
                this.pathBuffer = [];

                this.frameCounter = new Counter(0);
                this.debounceTimer = new Counter(25);

                this.drawColor = Color.HSLToRGB(40,.75,.5);
            },
            exec(params){
                /** @type {GlyphRenderer} */
                let glypher = this.glyphRenderer;
                let grid = glypher.grid;

                let mouse = this.inputManager.mouse;
                this.hoverPoint = grid.getClosestPoint(mouse.position, 20);

                let isHovering = !this.hoverPoint.equals(new V3(-1,-1));
                
                if(this.debounceTimer.over()) {
                    if(mouse.leftClick && isHovering) {
                        glypher.linkedPoints.push(this.hoverPoint);
                        this.debounceTimer.reset();
                    }
                    if(this.inputManager.keyboard['z']) {
                        glypher.linkedPoints.pop();
                        this.debounceTimer.reset();
                    }
                    if(this.inputManager.keyboard['x']) {
                        glypher.linkedPoints.push(new V3(-1,-1))
                        this.debounceTimer.reset();
                    }
                    if(this.inputManager.keyboard['c']) {
                        let text = '[\n';
                        glypher.linkedPoints.forEach((pt)=>{
                            text += `\tnew V3(${pt.x},${pt.y},${pt.z}),\n`;
                        });
                        text += ']';
                        console.log(text);

                        this.debounceTimer.reset();
                    }
                    if(this.inputManager.keyboard['s']) {
                        return 'save';
                    }
                    if(this.inputManager.keyboard['d']) {
                        return 'display';
                    }
                    if(this.inputManager.keyboard['w']) {
                        return 'write';
                    }
                    // Change Point Size Fun Stuff
                    /*
                    if(mouse.scrollDelta!==0 && isHovering) {
                        let ptData = grid.getPointData(this.hoverPoint);
                        if(ptData) {
                            let newSize = ptData.size + Math.sign(mouse.scrollDelta);
                            grid.alterPoint(
                                this.hoverPoint,
                                {
                                    size: newSize
                                }
                            )
                        }
                    }
                    if(this.inputManager.keyboard['r']) {
                        grid.alterAllPoints({size: 5});
                    }
                    */
                }


                this.frameCounter.count();
                this.debounceTimer.count();
                
                return this.name;
            },
            draw(params){
                this.renderer.fill()

                /** @type {GlyphRenderer} */
                let glypher = this.glyphRenderer;
                let grid = glypher.grid;

                let hoverPoint = this.hoverPoint;
                let lastPoint = glypher.linkedPoints[glypher.linkedPoints.length-1];
                let wave = glypher.getWaveDiff(1,1,1/10);

                grid.draw({
                    width: wave
                });
                // Draw Current Buffer
                grid.drawLinkedPoints(
                    glypher.linkedPoints,
                    {
                        color: this.drawColor,
                        width: wave
                    }
                );
                // Draw Link Preview
                grid.drawLink(
                    lastPoint || new V3(-1,-1),
                    hoverPoint,
                    {
                        color: this.drawColor.scale(0.75),
                        width: wave
                    }
                )
                grid.drawHoverPoint(
                    hoverPoint,
                    {
                        color: this.drawColor.scale(2),
                        edge: 0.2,
                        width: wave
                    }
                )

                this.renderer.draw();
            }
        })
        let save = new State({
            name: 'save',
            inputManager: this.inputManager,
            renderer: this.webGLRenderer,
            init(params){
                /** @type {GlyphRenderer} */
                this.glyphRenderer = glyphRenderer;
                
                this.nameBuffer = '';

                this.drawColor = Color.HSLToRGB(120,.75,.5);
            },
            exec(params){
                let chars = 'abcdefghijklmnopqrstuvwxyz';
                for(let i=0;i<chars.length;i++) {
                    if(this.inputManager.keyboard[chars[i]]) this.nameBuffer = chars[i];
                }
                if(this.inputManager.keyboard['Enter']) {
                    let glypher = this.glyphRenderer
                    glypher.saveGlyph(this.nameBuffer,glypher.linkedPoints);
                    
                    this.nameBuffer = '';
                    glypher.linkedPoints = [];
                    
                    return 'create';
                }
                if(this.inputManager.keyboard['Esc']) {
                    return 'create';
                }
                return this.name;
            },
            draw(params){
                this.renderer.fill()

                /** @type {GlyphRenderer} */
                let glypher = this.glyphRenderer;
                let grid = glypher.grid;
                let wave = glypher.getWaveDiff(1,1,1/10);

                grid.draw();
                // Draw Current Buffer
                grid.drawLinkedPoints(
                    glypher.linkedPoints,
                    {
                        color: this.drawColor,
                        width: wave
                    }
                );
                this.renderer.draw();
            }
        })
        let display = new State({
            name: 'display',
            inputManager: this.inputManager,
            renderer: this.webGLRenderer,
            init(params){
                /** @type {GlyphRenderer} */
                this.glyphRenderer = glyphRenderer;
                
                this.swapTimer = new Counter(120);
                this.displayIndex = 0;
                this.displayGlyph = this.glyphRenderer.savedGlyphs['*'];

                this.drawColor = Color.HSLToRGB(250,.75,.5);
            },
            exec(params){
                let savedGlyphs = this.glyphRenderer.savedGlyphs;
                let glyphCount = Object.keys(savedGlyphs).length;

                this.swapTimer.count();
                if(this.swapTimer.over()) {
                    this.displayIndex = (this.displayIndex + 1) % glyphCount
                    
                    let glyphKey = Object.keys(savedGlyphs)[this.displayIndex];

                    this.displayGlyph = savedGlyphs[glyphKey];
                    console.log(this.displayGlyph);

                    this.swapTimer.reset();
                }

                if(this.inputManager.keyboard['c']) {
                    console.log(JSON.stringify(savedGlyphs));
                }
                if(this.inputManager.keyboard['Enter'] || this.inputManager.keyboard['Esc']) {
                    return 'create';
                }
                return this.name;
            },
            draw(params){
                this.renderer.fill()

                /** @type {GlyphRenderer} */
                let glypher = this.glyphRenderer;
                let grid = glypher.grid;
                let wave = glypher.getWaveDiff(1,1,1/10);

                grid.draw();
                // Draw Current Buffer
                grid.drawLinkedPoints(
                    this.displayGlyph.path,
                    {
                        color: this.drawColor,
                        width: wave
                    }
                );
                this.renderer.draw();
            }
        })
        let write = new State({
            name: 'write',
            inputManager: this.inputManager,
            renderer: this.webGLRenderer,
            init(params){
                /** @type {GlyphRenderer} */
                this.glyphRenderer = glyphRenderer;
                
                this.nameBuffer = '';
                this.debounceTimer = new Counter(4);

                this.maxLineGlyphCount = Math.floor(
                    this.renderer.size
                    .div(this.glyphRenderer.gridScale)
                    .x
                    /2
                )
                -1
                ;

                this.drawColor = Color.HSLToRGB(180,.75,.5);
            },
            exec(params){
                this.debounceTimer.count();

                let savedGlyphs = this.glyphRenderer.savedGlyphs;
                let chars = Object.keys(savedGlyphs);

                if(this.debounceTimer.over()) {
                    for(let i=0;i<chars.length;i++) {
                        if(this.inputManager.keyboard[chars[i]]) {
                            this.nameBuffer += chars[i];
                            this.debounceTimer.reset();
                        }
                    }
                    if(this.inputManager.keyboard['Esc']) {
                        let glypher = this.glyphRenderer
                        
                        this.nameBuffer = '';
                        glypher.linkedPoints = [];
                        this.debounceTimer.reset();
                        
                        return 'create';
                    }
                    if(this.inputManager.keyboard['Backspace']) {
                        let trimmed = this.nameBuffer.slice(0,-1);
                        this.nameBuffer = trimmed;
                        this.debounceTimer.reset();
                    }
                }
                return this.name;
            },
            draw(params){
                this.renderer.fill()

                /** @type {GlyphRenderer} */
                let glypher = this.glyphRenderer;
                glypher.drawPhrase(
                    this.nameBuffer,
                    this.drawColor,
                    this.maxLineGlyphCount
                );
                
                this.renderer.draw();
            }
        })
        this.stateMachine = new StateMachine([create,save, display, write]);
    }
    getWaveDiff(base = 1,amp = 1,freq = 1,off = 0) {
        let wave = amp * Math.sin(off + this.frameCounter.currValue * freq);
        return base + wave;
    }
    saveGlyph(name,points) {
        this.savedGlyphs[name] = {
            path: points
        };
    }
    drawPhrase(phrase, color, lineWrap = 10) {
        let grid = this.grid;
        let basePosition = grid.position;

        let wave = this.getWaveDiff(1,1,1/5);

        for(let i=0; i<phrase.length; i++) {
            let char = phrase[i];
            let glyph = this.savedGlyphs[char];

            let idxOffset = new V3(
                2 * (i%lineWrap),
                2 * Math.floor(i/lineWrap)
            )
            let offset = this.gridScale.mult(idxOffset);
            grid.setPosition(basePosition.add(offset));

            grid.draw();

            let path = 

            // Draw Current Buffer
            grid.drawLinkedPoints(
                glyph.path,
                {
                    color: color,
                    width: wave
                }
            );
        }
        grid.setPosition(basePosition);
    }
    draw(){
        this.stateMachine.draw()
    }
}
