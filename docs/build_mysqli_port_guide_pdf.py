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


OUTPUT = "output/pdf/mysqli_port_3d_game_instructions.pdf"


def on_page(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#666666"))
    canvas.drawString(0.75 * inch, 0.45 * inch, "MySQLi 3D Game Instructions")
    canvas.drawRightString(7.75 * inch, 0.45 * inch, f"Page {doc.page}")
    canvas.restoreState()


def make_styles():
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "Title",
            parent=base["Title"],
            fontName="Helvetica-Bold",
            fontSize=22,
            leading=28,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#111111"),
            spaceAfter=10,
        ),
        "subtitle": ParagraphStyle(
            "Subtitle",
            parent=base["BodyText"],
            fontSize=10.5,
            leading=15,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#555555"),
            spaceAfter=18,
        ),
        "h1": ParagraphStyle(
            "Heading1",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=19,
            textColor=colors.HexColor("#111111"),
            spaceBefore=11,
            spaceAfter=7,
        ),
        "h2": ParagraphStyle(
            "Heading2",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=11.5,
            leading=15,
            textColor=colors.HexColor("#222222"),
            spaceBefore=7,
            spaceAfter=4,
        ),
        "body": ParagraphStyle(
            "Body",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=9.3,
            leading=13.5,
            textColor=colors.HexColor("#222222"),
            alignment=TA_LEFT,
            spaceAfter=6,
        ),
        "note": ParagraphStyle(
            "Note",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=8.8,
            leading=12.5,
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
            fontSize=8.1,
            leading=11.2,
            textColor=colors.HexColor("#333333"),
        ),
    }


def p(text, style):
    return Paragraph(text, style)


def bullet(text, style):
    return Paragraph(f"- {text}", style)


def code(text, style):
    escaped = (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\n", "<br/>")
    )
    return Paragraph(escaped, style)


def table(rows, col_widths):
    t = Table(rows, colWidths=col_widths, hAlign="LEFT", repeatRows=1)
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#111827")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.1),
                ("LEADING", (0, 0), (-1, -1), 10.6),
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


def story():
    s = make_styles()
    out = []

    out.append(p("MySQLi 3D Game Instructions", s["title"]))
    out.append(
        p(
            "Easy guide for the current PHP/MySQLi version of Liar's Dice - Buckshot Roulette",
            s["subtitle"],
        )
    )

    out.append(p("1. What This Version Is", s["h1"]))
    out.append(
        p(
            "The mysqli-port folder is the PHP/MySQLi version of the project. "
            "It now focuses on one game only: the 3D Liar's Dice - Buckshot Roulette browser game.",
            s["body"],
        )
    )
    out.append(
        p(
            "There is no admin panel and no separate practical mini-game. The PHP side now supports the 3D game with player accounts and a MySQLi leaderboard.",
            s["note"],
        )
    )

    out.append(p("2. Big Picture", s["h1"]))
    out.append(
        table(
            [
                ["Part", "Easy explanation"],
                ["3D game", "The playable game shown by public/browser-game.php."],
                ["Player account", "A normal user can register, login, and logout."],
                ["Leaderboard", "Finished 3D game scores are saved and shown in ranking order."],
                ["Database", "MySQL stores users and leaderboard entries."],
                ["Session", "PHP remembers who is logged in using $_SESSION."],
            ],
            [1.65 * inch, 5.2 * inch],
        )
    )

    out.append(p("3. Important Files", s["h1"]))
    out.append(
        table(
            [
                ["File", "What it does"],
                ["public/index.php", "Redirects straight to the 3D game."],
                ["public/browser-game.php", "Loads the 3D game and passes login info to JavaScript."],
                ["public/home.php", "Simple PHP webpage with links to the game and leaderboard."],
                ["public/login.php", "Lets an existing player login."],
                ["public/register.php", "Creates a new player account."],
                ["public/logout.php", "Logs the player out."],
                ["public/scores.php", "Shows the 3D game leaderboard from MySQL."],
                ["public/api/leaderboard.php", "JSON API used by the game to load and save scores."],
                ["src/Auth.php", "Handles register, login, logout, password hashing, and current user."],
                ["src/Leaderboard.php", "Reads and saves leaderboard entries with prepared statements."],
                ["src/Database.php", "Connects PHP to MySQL using MySQLi."],
                ["database/leaderboard.sql", "Creates the users and leaderboard_entries tables."],
            ],
            [2.15 * inch, 4.7 * inch],
        )
    )

    out.append(PageBreak())
    out.append(p("4. Database Tables", s["h1"]))
    out.append(
        table(
            [
                ["Table", "Purpose"],
                ["users", "Stores player accounts. Passwords are saved as password_hash values."],
                ["leaderboard_entries", "Stores finished 3D game scores. Each score belongs to one user."],
            ],
            [1.95 * inch, 4.9 * inch],
        )
    )
    out.append(
        p(
            "The important relationship is leaderboard_entries.user_id -> users.id. "
            "That means each saved score is connected to the player who earned it.",
            s["note"],
        )
    )

    out.append(p("5. How Login And Register Work", s["h1"]))
    out.append(bullet("A visitor opens register.php to create an account.", s["body"]))
    out.append(bullet("Auth.php checks that the username is valid.", s["body"]))
    out.append(bullet("Auth.php saves the password using password_hash, not plain text.", s["body"]))
    out.append(bullet("When logging in, Auth.php loads the user with a prepared statement.", s["body"]))
    out.append(bullet("password_verify checks the typed password against the stored hash.", s["body"]))
    out.append(bullet("If the login is correct, PHP saves the user in $_SESSION['user'].", s["body"]))
    out.append(code("$_SESSION['user'] = ['id' => 2, 'username' => 'playername'];", s["code"]))

    out.append(p("6. How The 3D Game Knows Who Is Logged In", s["h1"]))
    out.append(
        p(
            "browser-game.php starts a PHP session and asks Auth.php for the current user. "
            "Then it writes that user into JavaScript as window.__AUTH_USER__.",
            s["body"],
        )
    )
    out.append(code("window.__AUTH_USER__ = {\"id\":2,\"username\":\"playername\"};", s["code"]))
    out.append(
        p(
            "If nobody is logged in, window.__AUTH_USER__ is null. The game uses that to decide whether the player can save a score immediately.",
            s["note"],
        )
    )

    out.append(p("7. How Score Saving Works", s["h1"]))
    for line in [
        "The player finishes the 3D game.",
        "game.js builds a final summary: score, outcome, difficulty, turns, player HP, and dealer HP.",
        "If the player is logged in, the game lets them enter a codename and save.",
        "leaderboard-api.js sends the data to public/api/leaderboard.php using POST.",
        "leaderboard.php checks the PHP session to make sure a player is logged in.",
        "Leaderboard.php validates the codename and score fields.",
        "Leaderboard.php saves the row into leaderboard_entries using a MySQLi prepared statement.",
        "scores.php and the in-game leaderboard read the saved entries back from the database.",
    ]:
        out.append(bullet(line, s["body"]))

    out.append(PageBreak())
    out.append(p("8. What Happens If The Player Is Not Logged In", s["h1"]))
    out.append(
        p(
            "The game should not lose a finished score just because the player forgot to login first.",
            s["body"],
        )
    )
    for line in [
        "When the game ends, game.js stores the final result in localStorage.",
        "The game-over screen shows Login and Register buttons.",
        "The player clicks Login or Register.",
        "After authentication, the browser returns to browser-game.php.",
        "game.js sees the saved result in localStorage and restores the game-over screen.",
        "The logged-in player can now enter a codename and save the score.",
    ]:
        out.append(bullet(line, s["body"]))
    out.append(code("localStorage key: liars_dice_pending_score", s["code"]))

    out.append(p("9. Prepared Statements In Easy Terms", s["h1"]))
    out.append(
        p(
            "A prepared statement keeps SQL code separate from user input. This is safer than building SQL using raw text from forms or requests.",
            s["body"],
        )
    )
    out.append(code("$stmt = $db->prepare('SELECT id FROM users WHERE username = ?');\n$stmt->bind_param('s', $username);", s["code"]))
    out.append(
        p(
            "The question mark is a placeholder. bind_param safely puts the username into that placeholder.",
            s["note"],
        )
    )

    out.append(p("10. Simple Code Trace For Presentation", s["h1"]))
    out.append(p("Use this when explaining how one score moves through the project:", s["body"]))
    for line in [
        "The player finishes a round in the 3D game.",
        "game.js creates finalSummary.",
        "The player enters a codename.",
        "submitCodename() sends the finalSummary to LeaderboardApi.create().",
        "leaderboard-api.js makes a POST request to /api/leaderboard.php.",
        "leaderboard.php checks Auth::currentUser() from the session.",
        "Leaderboard::create() validates the data.",
        "MySQLi inserts the score into leaderboard_entries with user_id.",
        "scores.php later loads entries joined with users.username.",
    ]:
        out.append(bullet(line, s["body"]))

    out.append(p("11. Rubric-Friendly Points", s["h1"]))
    out.append(
        table(
            [
                ["Requirement", "Where it appears"],
                ["PHP/MySQLi", "Database.php, Auth.php, Leaderboard.php"],
                ["Login/register", "login.php, register.php, Auth.php"],
                ["Password hash", "Auth.php uses password_hash and password_verify"],
                ["Prepared statements", "Auth.php and Leaderboard.php"],
                ["Foreign key", "leaderboard_entries.user_id references users.id"],
                ["Clear UI flow", "Game over screen tells logged-out users to login/register"],
                ["Leaderboard", "scores.php and the in-game leaderboard"],
                ["3D game only", "browser-game.php is the only playable game page"],
            ],
            [2.15 * inch, 4.7 * inch],
        )
    )

    out.append(PageBreak())
    out.append(p("12. How To Run It", s["h1"]))
    out.append(p("1. Import the SQL file into MySQL:", s["body"]))
    out.append(code("mysqli-port/database/leaderboard.sql", s["code"]))
    out.append(p("2. Start the PHP server from mysqli-port:", s["body"]))
    out.append(code("php -S 127.0.0.1:8080 -t public", s["code"]))
    out.append(p("3. Open the game:", s["body"]))
    out.append(code("http://127.0.0.1:8080/", s["code"]))

    out.append(p("13. What To Study First", s["h1"]))
    for item in [
        "Start with public/browser-game.php to see how PHP loads the 3D game.",
        "Read src/Auth.php to understand player login/register.",
        "Read public/assets/js/game.js around finishGame and submitCodename.",
        "Read public/api/leaderboard.php to see the save-score API.",
        "Read src/Leaderboard.php to see the MySQLi prepared statements.",
        "Read public/scores.php to see how leaderboard rows are displayed.",
        "Read database/leaderboard.sql to understand the users and leaderboard_entries tables.",
    ]:
        out.append(bullet(item, s["body"]))

    out.append(
        p(
            "Best study method: follow one action at a time. Example: finish a game, enter a codename, then follow the data from game.js to leaderboard-api.js to leaderboard.php to Leaderboard.php to MySQL.",
            s["note"],
        )
    )

    out.append(Spacer(1, 0.2 * inch))
    out.append(p("End of guide.", s["small"]))
    return out


def main():
    doc = BaseDocTemplate(
        OUTPUT,
        pagesize=letter,
        rightMargin=0.75 * inch,
        leftMargin=0.75 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.7 * inch,
        title="MySQLi 3D Game Instructions",
        author="Codex",
    )
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="normal")
    doc.addPageTemplates([PageTemplate(id="page", frames=[frame], onPage=on_page)])
    doc.build(story())


if __name__ == "__main__":
    main()
