#!/usr/bin/env python3
import os
import sys
import json
import re
import requests

def validate_invoice_id(invoice_id):
    """
    Verifica se l'ID fattura è nel formato corretto
    """
    return re.match(r'^[a-z0-9]+-\d+$', invoice_id) is not None

def check_invoice_with_sellauth(invoice_id):
    """
    Verifica l'ID fattura utilizzando l'API di Sellauth
    """
    try:
        api_key = os.getenv('SELLAUTH_API_KEY')
        if not api_key:
            raise Exception("API key non configurata")

        url = f"https://api.sellauth.app/v1/invoices/verify/{invoice_id}"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }

        response = requests.get(url, headers=headers)

        if response.status_code == 200:
            return {
                "valid": True,
                "error": None,
                "details": response.json()
            }
        else:
            return {
                "valid": False,
                "error": "Fattura non valida o non trovata",
                "details": None
            }

    except Exception as e:
        return {
            "valid": False,
            "error": str(e),
            "details": None
        }

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(json.dumps({"valid": False, "error": "ID fattura non fornito", "details": None}))
        sys.exit(1)

    invoice_id = sys.argv[1]
    result = check_invoice_with_sellauth(invoice_id)
    print(json.dumps(result))