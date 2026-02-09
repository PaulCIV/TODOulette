*Installing Node and npm*

Open your terminal

Run **curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.1/install.sh | bash.**

Run **source ~/.bashrc.**

Run **nvm install node**

Verify you have node by running **node -v**

Verify you have npm by running **npm -v**



*Installing a build tool (Vite)*

Run **npm install -g create-vite**

Verify the installation with result similar to this: added 1 package in 649ms

Run **npm create vite@latest my-react-app -- --template react**

If you receive this message or similar then press y and press Enter: 

	*Need to install the following packages:*

	*create-vite@6.5.0*

	*Ok to proceed? (y)*

Verify the React application is running (it should look something like this):

&nbsp;	*VITE v6.3.5  ready in 217 ms*



	*➜ Local: http://localhost:5173/*

	*➜ Network: use --host to expose*

	*➜ press h + enter to show help*

If the app does not automatically open:

Run **cd my-react-app**

Run **npm install**

Run **npm run dev**

Verify the React application is running (it should look something like this):

	<i>VITE v6.3.5  ready in 217 ms</i>



<i>	➜ Local: http://localhost:5173/</i>

<i>	➜ Network: use --host to expose</i>

<i>	➜ press h + enter to show help</i>

Open your browser and type **localhost:5173** into the address bar to see your app

