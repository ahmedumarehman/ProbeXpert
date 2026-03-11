import subprocess


def discover_subdomains(url: str):
    """
    Enumerate subdomains for the given domain using subfinder.
    The '-silent' flag outputs only the discovered subdomains.
    """
    try:
        result = subprocess.run(
            ["subfinder", "-d", url, "-silent"],
            capture_output=True,
            text=True,
            check=False
        )

        if result.returncode != 0:
            return {"error": result.stderr.strip()}

        subdomains = result.stdout.strip().splitlines()
        return subdomains

    except Exception as e:
        return {"error": str(e)}
