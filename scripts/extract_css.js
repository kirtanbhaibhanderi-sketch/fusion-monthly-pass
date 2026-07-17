const { Project, SyntaxKind } = require('ts-morph');
const fs = require('fs');
const path = require('path');

const project = new Project();
project.addSourceFilesAtPaths('src/app/**/*.tsx');

let cssOutput = '/* --- EXTRACTED CSS --- */\n\n';

function toKebabCase(str) {
    return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
}

function processStyleObject(objExpr, className) {
    let cssRules = [];
    for (const prop of objExpr.getProperties()) {
        if (prop.getKind() === SyntaxKind.PropertyAssignment) {
            const key = prop.getName();
            const init = prop.getInitializer();
            
            if (init.getKind() === SyntaxKind.StringLiteral || init.getKind() === SyntaxKind.NoSubstitutionTemplateLiteral) {
                const value = init.getLiteralValue();
                cssRules.push(`  ${toKebabCase(key)}: ${value};`);
            } else if (init.getKind() === SyntaxKind.NumericLiteral) {
                const value = init.getLiteralValue();
                const needsPx = !['opacity', 'zIndex', 'fontWeight', 'lineHeight', 'flex', 'flexGrow', 'flexShrink'].includes(key);
                cssRules.push(`  ${toKebabCase(key)}: ${value}${needsPx && value !== 0 ? 'px' : ''};`);
            } else {
                // If it's a complex expression (e.g., conditional or variable), we can't extract it entirely to static CSS.
                // We'll skip this specific property and leave it in the inline style, OR we skip the whole style block.
                return null;
            }
        } else if (prop.getKind() === SyntaxKind.ShorthandPropertyAssignment) {
             return null;
        } else if (prop.getKind() === SyntaxKind.SpreadAssignment) {
             return null;
        }
    }
    
    if (cssRules.length === 0) return null;
    
    cssOutput += `.${className} {\n${cssRules.join('\n')}\n}\n\n`;
    return true;
}

const sourceFiles = project.getSourceFiles();

for (const sourceFile of sourceFiles) {
    let styleCounter = 1;
    const baseName = path.basename(sourceFile.getFilePath(), '.tsx').replace(/\[|\]/g, '').toLowerCase();
    const dirName = path.basename(path.dirname(sourceFile.getFilePath())).replace(/\[|\]/g, '').toLowerCase();
    const prefix = baseName === 'page' ? dirName : baseName;
    
    const jsxElements = [...sourceFile.getDescendantsOfKind(SyntaxKind.JsxOpeningElement), ...sourceFile.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement)];
    
    for (const jsx of jsxElements) {
        const styleAttr = jsx.getAttribute('style');
        if (styleAttr && styleAttr.getKind() === SyntaxKind.JsxAttribute) {
            const init = styleAttr.getInitializer();
            if (init && init.getKind() === SyntaxKind.JsxExpression) {
                const expr = init.getExpression();
                if (expr && expr.getKind() === SyntaxKind.ObjectLiteralExpression) {
                    const objExpr = expr;
                    
                    // Check if it's 100% static
                    const className = `${prefix}-style-${styleCounter}`;
                    const success = processStyleObject(objExpr, className);
                    
                    if (success) {
                        // Remove the style attribute
                        styleAttr.remove();
                        
                        // Add or append to className
                        const classNameAttr = jsx.getAttribute('className');
                        if (classNameAttr) {
                            const cnInit = classNameAttr.getInitializer();
                            if (cnInit.getKind() === SyntaxKind.StringLiteral) {
                                const oldVal = cnInit.getLiteralValue();
                                classNameAttr.setInitializer(`"${oldVal} ${className}"`);
                            } else if (cnInit.getKind() === SyntaxKind.JsxExpression) {
                                // It's an expression like className={active ? 'a' : 'b'}
                                // We wrap it: className={\`\${...} ${className}\`}
                                const innerExpr = cnInit.getExpression().getText();
                                classNameAttr.setInitializer(`{\`${innerExpr.startsWith('\`') ? innerExpr.slice(1, -1) : `\${${innerExpr}}`} ${className}\`}`);
                            }
                        } else {
                            jsx.addAttribute({ name: 'className', initializer: `"${className}"` });
                        }
                        styleCounter++;
                    }
                }
            }
        }
    }
}

project.saveSync();
fs.writeFileSync('src/app/extracted.css', cssOutput);
console.log('Extraction complete. Check src/app/extracted.css');
