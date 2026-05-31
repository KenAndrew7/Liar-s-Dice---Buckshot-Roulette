from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


OUTPUT = "output/pdf/liars_dice_buckshot_code_guide.pdf"


def on_page(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#666666"))
    canvas.drawString(0.75 * inch, 0.45 * inch, "Liar's Dice - Buckshot Roulette Code Guide")
    canvas.drawRightString(7.75 * inch, 0.45 * inch, f"Page {doc.page}")
    canvas.restoreState()


def styles():
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "Title",
            parent=base["Title"],
            fontName="Helvetica-Bold",
            fontSize=24,
            leading=30,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#111111"),
            spaceAfter=14,
        ),
        "subtitle": ParagraphStyle(
            "Subtitle",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=11,
            leading=16,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#555555"),
            spaceAfter=18,
        ),
        "h1": ParagraphStyle(
            "Heading1",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=16,
            leading=20,
            textColor=colors.HexColor("#111111"),
            spaceBefore=12,
            spaceAfter=8,
        ),
        "h2": ParagraphStyle(
            "Heading2",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=16,
            textColor=colors.HexColor("#222222"),
            spaceBefore=8,
            spaceAfter=5,
        ),
        "body": ParagraphStyle(
            "Body",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=14,
            textColor=colors.HexColor("#222222"),
            alignment=TA_LEFT,
            spaceAfter=6,
        ),
        "note": ParagraphStyle(
            "Note",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=9,
            leading=13,
            textColor=colors.HexColor("#333333"),
            backColor=colors.HexColor("#F3F4F6"),
            borderColor=colors.HexColor("#D1D5DB"),
            borderWidth=0.5,
            borderPadding=7,
            spaceBefore=5,
            spaceAfter=8,
        ),
        "code": ParagraphStyle(
            "Code",
            parent=base["Code"],
            fontName="Courier",
            fontSize=8,
            leading=11,
            textColor=colors.HexColor("#111827"),
            backColor=colors.HexColor("#F9FAFB"),
            borderColor=colors.HexColor("#E5E7EB"),
            borderWidth=0.5,
            borderPadding=5,
            spaceBefore=3,
            spaceAfter=7,
        ),
        "small": ParagraphStyle(
            "Small",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=12,
            textColor=colors.HexColor("#333333"),
        ),
    }


def p(text, style):
    return Paragraph(text, style)


def bullet(text, style):
    return Paragraph(f"- {text}", style)


def path(text, style):
    return Paragraph(f"<font name='Courier'>{text}</font>", style)


def table(rows, col_widths):
    t = Table(rows, colWidths=col_widths, hAlign="LEFT", repeatRows=1)
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#111827")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("LEADING", (0, 0), (-1, -1), 11),
                ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#D1D5DB")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F9FAFB")]),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    return t


def build_story():
    s = styles()
    story = []

    story.append(p("Liar's Dice - Buckshot Roulette", s["title"]))
    story.append(p("Beginner-Friendly Code Guide for the PHP Port and Netlify Version", s["subtitle"]))
    story.append(p("Goal of this guide", s["h1"]))
    story.append(
        p(
            "This guide teaches how the project is organized and how the main code pieces work together. "
            "It uses simple terms and avoids deep technical language where possible. You can use it as a map while opening the files in your editor.",
            s["body"],
        )
    )
    story.append(
        p(
            "Important idea: this project started as a PHP port, but the live Netlify version now serves a static HTML page plus JavaScript. "
            "The leaderboard uses a Netlify backend function that talks to MongoDB.",
            s["note"],
        )
    )

    story.append(p("1. The Project In One Sentence", s["h1"]))
    story.append(
        p(
            "This is a browser game where PHP or static HTML sets up the page, JavaScript runs the actual game, Three.js draws the 3D scene, "
            "CSS controls the look, and a small backend saves leaderboard scores.",
            s["body"],
        )
    )

    story.append(p("2. PHP Project Mental Model", s["h1"]))
    story.append(
        p(
            "A normal PHP website often builds HTML on the server before sending it to the browser. "
            "This project still has that PHP version, but for Netlify we also created an index.html version because Netlify does not run PHP files like a traditional PHP server.",
            s["body"],
        )
    )
    story.append(bullet("Local PHP mode uses public/index.php and PHP templates.", s["body"]))
    story.append(bullet("Netlify mode uses public/index.html and JavaScript modules.", s["body"]))
    story.append(bullet("Both versions share the same CSS and JavaScript game files.", s["body"]))
    story.append(
        p(
            "Simple way to remember it: PHP prepares the table, JavaScript plays the game.",
            s["note"],
        )
    )

    story.append(p("3. Folder Map", s["h1"]))
    rows = [
        ["Folder / File", "What it is for"],
        [path("php-port/public/", s["small"]), "The website files that the browser can load."],
        [path("php-port/public/index.php", s["small"]), "The local PHP entry page. Use this with PHP's built-in server."],
        [path("php-port/public/index.html", s["small"]), "The Netlify/static entry page. This is what the live site uses."],
        [path("php-port/public/views/templates.php", s["small"]), "PHP UI templates for the PHP version."],
        [path("php-port/public/assets/js/", s["small"]), "Browser JavaScript for gameplay, UI, 3D scene, audio, and leaderboard calls."],
        [path("php-port/public/assets/css/style.css", s["small"]), "All main styling and click behavior rules."],
        [path("php-port/netlify/functions/", s["small"]), "Netlify backend functions. Used for leaderboard API routes."],
        [path("php-port/server/", s["small"]), "Shared backend code used by the Netlify function."],
    ]
    story.append(table(rows, [2.55 * inch, 4.3 * inch]))

    story.append(p("4. What Each Main File Does", s["h1"]))
    file_rows = [
        ["File", "Plain-English role"],
        [path("game.js", s["small"]), "The main boss of the game. It stores the state and reacts to button clicks."],
        [path("rules.js", s["small"]), "The rulebook. It has helper functions for bids, dice, shots, and dev shortcuts."],
        [path("ui.js", s["small"]), "Builds the visible interface from the current game state."],
        [path("scene.js", s["small"]), "Controls the 3D gun, dice, camera, and animations."],
        [path("audio.js", s["small"]), "Plays click, shot, blank, and reload sounds."],
        [path("leaderboard-api.js", s["small"]), "The browser messenger for loading and saving leaderboard entries."],
        [path("leaderboard-handler.mjs", s["small"]), "The backend leaderboard manager that talks to MongoDB."],
        [path("style.css", s["small"]), "Controls layout, colors, panels, buttons, and whether parts can be clicked."],
    ]
    story.append(table(file_rows, [2.1 * inch, 4.75 * inch]))

    story.append(PageBreak())
    story.append(p("5. The Game Flow", s["h1"]))
    story.append(p("The game moves through states. A state is just a label that says what is happening right now.", s["body"]))
    state_rows = [
        ["State", "Meaning"],
        ["START", "Title screen. Player has not started yet."],
        ["RELOAD", "The chamber is filled with live and blank shells."],
        ["ROLL", "Player and dealer dice are rolled."],
        ["PLAYER_TURN", "Player can bid, call liar, or use items."],
        ["DEALER_TURN", "Dealer decides what to do."],
        ["REVEAL", "Dice are revealed after someone calls liar."],
        ["AIM_SELECT", "The gun holder chooses the target."],
        ["SHOOT", "The shot is ready."],
        ["SHOOTING_ANIMATION", "The gun animation is playing."],
        ["GAME_OVER", "Final result and leaderboard codename input."],
    ]
    story.append(table(state_rows, [1.8 * inch, 5.05 * inch]))
    story.append(
        p(
            "Most bugs in game flow can be understood by asking: what state am I in, and what code should move me to the next state?",
            s["note"],
        )
    )

    story.append(p("6. How One Button Click Works", s["h1"]))
    story.append(p("Example: the player presses PULL TRIGGER.", s["body"]))
    story.append(bullet("ui.js displays a button with data-action='pull-trigger'.", s["body"]))
    story.append(bullet("game.js listens for button clicks in bindEvents().", s["body"]))
    story.append(bullet("game.js sees the action and calls pullTrigger().", s["body"]))
    story.append(bullet("pullTrigger() changes the state to SHOOTING_ANIMATION.", s["body"]))
    story.append(bullet("scene.js plays the shooting animation.", s["body"]))
    story.append(bullet("when animation finishes, game.js applies damage or blank-shot behavior.", s["body"]))
    story.append(bullet("game.js moves the game to the next state.", s["body"]))

    story.append(p("7. How PHP Fits In", s["h1"]))
    story.append(
        p(
            "In the PHP version, public/index.php creates the first HTML page. It also writes a JavaScript config object called window.__GAME_CONFIG__. "
            "That config contains values like max health, item names, and item descriptions.",
            s["body"],
        )
    )
    story.append(p("Local PHP run command:", s["h2"]))
    story.append(p("php -S 127.0.0.1:8080 -t php-port/public", s["code"]))
    story.append(
        p(
            "When you open http://127.0.0.1:8080, PHP sends the page to the browser. After that, JavaScript takes over most of the work.",
            s["body"],
        )
    )
    story.append(
        p(
            "Netlify does not run index.php for this setup. That is why public/index.html exists. It contains the same kind of setup, but without needing PHP.",
            s["note"],
        )
    )

    story.append(p("8. How The UI Templates Work", s["h1"]))
    story.append(
        p(
            "The UI uses small templates. A template is like a reusable shape with blanks in it. "
            "For example, a health bar template has a blank for the CSS class. ui.js fills that blank depending on the current state.",
            s["body"],
        )
    )
    story.append(bullet("PHP mode templates live in public/views/templates.php.", s["body"]))
    story.append(bullet("Netlify/static templates live inside public/index.html.", s["body"]))
    story.append(bullet("ui.js fills templates and puts the final HTML into the page.", s["body"]))

    story.append(PageBreak())
    story.append(p("9. Dev Mode", s["h1"]))
    story.append(
        p(
            "Dev mode is a shortcut panel for faster testing. It is not meant for normal players. "
            "It helps you skip waiting and force useful test situations.",
            s["body"],
        )
    )
    dev_rows = [
        ["Button", "What it does"],
        ["NEXT", "Skips or advances slow states, such as reload, rolling, dealer turn, or dealer shot."],
        ["LIVE", "Forces the current chamber shell to LIVE."],
        ["BLANK", "Forces the current chamber shell to BLANK."],
        ["ITEMS", "Gives useful test items quickly."],
        ["DEALER 1HP", "Makes the dealer close to losing."],
        ["YOU 1HP", "Makes the player close to losing."],
        ["HEAL", "Restores the player."],
        ["WIN / LOSE", "Jumps straight to the ending flow."],
    ]
    story.append(table(dev_rows, [1.8 * inch, 5.05 * inch]))
    story.append(
        p(
            "If dev buttons are visible but cannot be clicked, check style.css. The UI root disables clicks by default, so clickable panels must be listed with pointer-events: auto.",
            s["note"],
        )
    )

    story.append(p("10. Leaderboard And MongoDB", s["h1"]))
    story.append(p("The leaderboard needs a backend because the browser should not directly save scores to MongoDB.", s["body"]))
    story.append(bullet("The browser calls /api/leaderboard.", s["body"]))
    story.append(bullet("Netlify sends that to netlify/functions/leaderboard.mjs.", s["body"]))
    story.append(bullet("That function calls server/leaderboard-handler.mjs.", s["body"]))
    story.append(bullet("leaderboard-handler.mjs connects to MongoDB and saves or loads entries.", s["body"]))
    story.append(p("Required Netlify environment variable:", s["h2"]))
    story.append(p("MONGO_URI=mongodb+srv://...", s["code"]))
    story.append(
        p(
            "If the leaderboard fails with connection refused or TLS errors, the most common causes are a wrong connection string, wrong password, or MongoDB Atlas Network Access blocking Netlify.",
            s["note"],
        )
    )

    story.append(p("11. Common Debugging Paths", s["h1"]))
    debug_rows = [
        ["Problem", "Where to look first"],
        ["Button does nothing", "game.js bindEvents(), then style.css pointer-events."],
        ["UI text or layout is wrong", "ui.js, index.html templates, templates.php, style.css."],
        ["Game state gets stuck", "game.js state transitions, especially timers and callbacks."],
        ["Gun/camera animation is wrong", "scene.js."],
        ["Leaderboard will not load", "leaderboard-api.js, leaderboard-handler.mjs, Netlify env vars, MongoDB Atlas Network Access."],
        ["Local PHP page differs from Netlify page", "Compare index.php/templates.php with index.html."],
    ]
    story.append(table(debug_rows, [2.1 * inch, 4.75 * inch]))

    story.append(p("12. Safe Way To Change The Project", s["h1"]))
    story.append(bullet("Change one thing at a time.", s["body"]))
    story.append(bullet("If you change PHP templates, also check index.html if the live Netlify page needs the same UI.", s["body"]))
    story.append(bullet("If you change game rules, prefer putting simple helper behavior in rules.js.", s["body"]))
    story.append(bullet("If you change visible UI, check ui.js and style.css together.", s["body"]))
    story.append(bullet("After changing Netlify environment variables, redeploy.", s["body"]))
    story.append(bullet("After changing code, test locally when possible and redeploy when ready.", s["body"]))

    story.append(p("13. Suggested Learning Order", s["h1"]))
    story.append(p("Open these files in this order:", s["body"]))
    for item in [
        "php-port/public/index.html",
        "php-port/public/index.php",
        "php-port/public/assets/js/game.js",
        "php-port/public/assets/js/rules.js",
        "php-port/public/assets/js/ui.js",
        "php-port/public/assets/css/style.css",
        "php-port/public/assets/js/scene.js",
        "php-port/public/assets/js/leaderboard-api.js",
        "php-port/server/leaderboard-handler.mjs",
    ]:
        story.append(path(item, s["body"]))

    story.append(
        p(
            "Do not try to understand every file in one sitting. Pick one action, such as Start Game or Pull Trigger, then follow how it moves through the files.",
            s["note"],
        )
    )

    return story


def main():
    doc = BaseDocTemplate(
        OUTPUT,
        pagesize=letter,
        rightMargin=0.75 * inch,
        leftMargin=0.75 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.7 * inch,
        title="Liar's Dice - Buckshot Roulette Code Guide",
        author="Codex",
    )
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="normal")
    doc.addPageTemplates([PageTemplate(id="page", frames=[frame], onPage=on_page)])
    doc.build(build_story())


if __name__ == "__main__":
    main()
