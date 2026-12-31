"""What Nilo is doing right now, told from the real steps of the turn.

The app asks for it while waiting. Phrases never carry names or values.
"""

READING_MESSAGE = ["Lendo o que você escreveu", "Separando o que você pediu"]
AFTER_LOOKUP = ["Cruzando as informações", "Preparando a resposta"]

_MONTHS = (
    "janeiro fevereiro março abril maio junho "
    "julho agosto setembro outubro novembro dezembro"
).split()

_BY_TOOL = {
    "get_month_summary": "Olhando o seu mês",
    "search_transactions": "Buscando suas movimentações",
    "get_budgets": "Conferindo seus limites",
    "get_profile": "Vendo o que já sei sobre você",
    "list_categories": "Vendo suas categorias",
    "list_imports": "Conferindo os arquivos que você já enviou",
    "get_savings": "Avaliando sua reserva e seus investimentos",
    "propose_transactions": "Separando os lançamentos",
    "propose_categories": "Organizando as categorias",
    "propose_budgets": "Montando os limites",
    "propose_investment": "Anotando onde você guarda",
    "propose_investment_move": "Anotando o valor guardado",
    "propose_reserve_goal": "Calculando a meta da reserva",
    "propose_profile_update": "Atualizando seu perfil",
}


def reading_file(number: int, total: int) -> list[str]:
    name = "o arquivo" if total == 1 else f"o arquivo {number} de {total}"
    return [
        f"Lendo {name}",
        "Separando as movimentações",
        "Conferindo o que já está no Nexa",
    ]


def after_tools(calls: list[dict]) -> list[str]:
    phrases = []
    for call in calls:
        phrase = _BY_TOOL.get(call["name"])
        month = str((call.get("input") or {}).get("month") or "")
        if call["name"] == "get_month_summary" and month[5:7].isdigit():
            number = int(month[5:7])
            if 1 <= number <= 12:
                phrase = f"Olhando os números de {_MONTHS[number - 1]}"
        if phrase and phrase not in phrases:
            phrases.append(phrase)
    return phrases + AFTER_LOOKUP
