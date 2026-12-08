# Connect SIMON AI to LM Studio on Windows

SIMON supports two AI connections: OpenAI for online use and LM Studio for a model served by a computer on the same local network. SIMON chooses between the configured connections automatically.

## 1. Prepare LM Studio

1. Install and open LM Studio on the Windows computer.
2. Download a chat/instruct model that supports tool or function calling if you want SIMON to control phone apps. A plain chat model may answer questions but may not be able to execute SIMON's phone-control tools.
3. Load the model in LM Studio.
4. Open **Developer** and start the local server.
5. Enable **Serve on Local Network** so the Android phone can reach the computer.
6. If you enable server authentication, keep the token private; enter it in SIMON's optional LM Studio API-key field.

LM Studio normally exposes an OpenAI-compatible API on port 1234.

## 2. Find the Windows computer's address

On Windows, open Command Prompt and run:

```bat
ipconfig
```

Find the active Wi-Fi adapter's **IPv4 Address**, for example `192.168.1.25`.

Keep the phone and computer on the same Wi-Fi network. In SIMON's LM Studio connection, enter:

```text
http://192.168.1.25:1234/v1
```

Replace the example IP with the actual address of your computer. Leave the model field as `auto`; SIMON asks LM Studio for the model ID exposed by its `/v1/models` endpoint.

If Windows Firewall asks, allow LM Studio on your private network. Do not expose the server to the public internet. Use authentication when serving beyond localhost, and keep the server limited to your trusted LAN.

## 3. Test the connection

Save the LM Studio connection and use **Test connection**. A successful test confirms that SIMON can reach the server and receive a basic chat response. Phone automation additionally requires a model with compatible tool/function-calling support.

## 4. How automatic routing works

- With working internet, SIMON prefers OpenAI and can fall back to LM Studio.
- Without internet, SIMON tries LM Studio if the computer is still reachable over the local network.
- If the computer is off, the server is stopped, or the phone is on another network, LM Studio cannot be reached.
- This is local-network operation, not an on-phone model. It does not use the phone's RAM to load the LLM.
- The optional embedded phone model remains disabled by default to avoid loading a large model on budget devices.

LM Studio can run models and its local server without internet once the model files are downloaded. See the [LM Studio offline documentation](https://lmstudio.ai/docs/app/offline) and [local network server guide](https://lmstudio.ai/docs/developer/core/server/serve-on-network).
